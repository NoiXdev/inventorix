<?php

use Carbon\Carbon;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Incidents grow into maintenances. Only DB::table is used, so the migration
 * stays valid whatever happens to the models later.
 */
return new class extends Migration
{
    private const INCIDENT_CLASS = 'App\\Models\\Incident';

    private const MAINTENANCE_CLASS = 'App\\Models\\Maintenance';

    private const DATE_KEYS = ['open_date' => 'start_date', 'closed_date' => 'completion_date'];

    public function up(): void
    {
        Schema::create('maintenances', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('asset_id')->constrained('assets')->cascadeOnDelete();
            $table->foreignUuid('supplier_id')->nullable()->constrained('suppliers')->nullOnDelete();
            $table->string('type', 32);
            $table->string('title');
            $table->text('notes')->nullable();
            $table->date('start_date');
            $table->date('completion_date')->nullable();
            $table->boolean('is_warranty')->default(false);
            $table->decimal('cost', 10, 2)->nullable();
            $table->foreignUuid('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        DB::transaction(function () {
            $map = [];
            foreach (DB::table('incidents')->orderBy('id')->get() as $incident) {
                $uuid = (string) Str::uuid();
                $map[(string) $incident->id] = $uuid;

                DB::table('maintenances')->insert([
                    'id' => $uuid,
                    'asset_id' => $incident->asset_id,
                    'type' => 'repair',
                    'title' => $incident->title,
                    'notes' => $incident->notes,
                    'start_date' => Carbon::parse($incident->open_date)->toDateString(),
                    'completion_date' => $incident->closed_date ? Carbon::parse($incident->closed_date)->toDateString() : null,
                    'is_warranty' => false,
                    'cost' => null,
                    'created_at' => $incident->created_at,
                    'updated_at' => $incident->updated_at,
                ]);
            }

            $this->repointActivities(self::INCIDENT_CLASS, self::MAINTENANCE_CLASS, 'incident', 'maintenance', $map, self::DATE_KEYS);
            $this->renamePermissions('incidents', 'maintenances');
        });

        Schema::drop('incidents');
    }

    public function down(): void
    {
        Schema::create('incidents', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('asset_id')->constrained('assets')->cascadeOnDelete();
            $table->text('notes')->nullable();
            $table->string('title');
            $table->dateTime('open_date');
            $table->dateTime('closed_date')->nullable();
            $table->timestamps();
        });

        // Type, supplier, cost and warranty flag are lost on the way back.
        DB::transaction(function () {
            $map = [];
            foreach (DB::table('maintenances')->orderBy('created_at')->orderBy('id')->get() as $m) {
                $map[$m->id] = (string) DB::table('incidents')->insertGetId([
                    'asset_id' => $m->asset_id,
                    'notes' => $m->notes,
                    'title' => $m->title,
                    'open_date' => Carbon::parse($m->start_date)->startOfDay()->toDateTimeString(),
                    'closed_date' => $m->completion_date ? Carbon::parse($m->completion_date)->startOfDay()->toDateTimeString() : null,
                    'created_at' => $m->created_at,
                    'updated_at' => $m->updated_at,
                ]);
            }

            $this->repointActivities(self::MAINTENANCE_CLASS, self::INCIDENT_CLASS, 'maintenance', 'incident', $map, array_flip(self::DATE_KEYS), true);
            $this->renamePermissions('maintenances', 'incidents');
        });

        Schema::drop('maintenances');
    }

    /**
     * Rows whose subject id is not in the map are repointed in type and log name
     * only when $skipUnmapped is false; when true they are left untouched.
     *
     * @param  array<string, string>  $idMap  old subject id => new subject id
     * @param  array<string, string>  $keyMap  logged attribute name => new name
     */
    private function repointActivities(string $fromClass, string $toClass, string $fromLog, string $toLog, array $idMap, array $keyMap, bool $skipUnmapped = false): void
    {
        foreach (DB::table('activity_log')->where('subject_type', $fromClass)->get() as $row) {
            if ($skipUnmapped && ! isset($idMap[$row->subject_id])) {
                continue;
            }

            $update = ['subject_type' => $toClass, 'log_name' => $toLog];

            if (isset($idMap[$row->subject_id])) {
                $update['subject_id'] = $idMap[$row->subject_id];
            }

            foreach (['attribute_changes', 'properties'] as $column) {
                $decoded = $row->{$column} === null ? null : json_decode($row->{$column}, true);

                if (is_array($decoded)) {
                    $renamed = $this->renameKeys($decoded, $keyMap);

                    if ($renamed !== $decoded) {
                        $update[$column] = json_encode($renamed, JSON_UNESCAPED_UNICODE);
                    }
                }
            }

            DB::table('activity_log')->where('id', $row->id)->update($update);
        }
    }

    /**
     * Renames keys at the top level and inside the `attributes` / `old` diffs.
     *
     * @param  array<string, mixed>  $data
     * @param  array<string, string>  $keyMap
     * @return array<string, mixed>
     */
    private function renameKeys(array $data, array $keyMap): array
    {
        $rename = fn (array $a): array => array_combine(
            array_map(fn ($k) => $keyMap[$k] ?? $k, array_keys($a)),
            array_values($a),
        );

        foreach (['attributes', 'old'] as $diff) {
            if (isset($data[$diff]) && is_array($data[$diff])) {
                $data[$diff] = $rename($data[$diff]);
            }
        }

        return $rename($data);
    }

    /** Renames `<from>.x` to `<to>.x` in every group's and user's permission map, values untouched. */
    private function renamePermissions(string $from, string $to): void
    {
        foreach (['groups', 'users'] as $table) {
            foreach (DB::table($table)->whereNotNull('permissions')->get(['id', 'permissions']) as $row) {
                $map = json_decode($row->permissions, true);

                if (! is_array($map)) {
                    continue;
                }

                $renamed = [];
                foreach ($map as $key => $value) {
                    $renamed[str_starts_with($key, $from.'.') ? $to.substr($key, strlen($from)) : $key] = $value;
                }

                if ($renamed !== $map) {
                    DB::table($table)->where('id', $row->id)->update(['permissions' => json_encode($renamed, JSON_UNESCAPED_UNICODE)]);
                }
            }
        }
    }
};
