<?php

namespace App\Reports;

use App\Services\ReportExportService;
use App\Support\Locale\Formats;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

abstract class AbstractReport
{
    /** @var array<string, mixed> */
    protected array $filters = [];

    abstract public static function reportKey(): string;

    abstract public static function reportLabel(): string;

    abstract public static function reportDescription(): string;

    /** A lucide-react icon name. */
    abstract public static function icon(): string;

    /** @return array<int, array<string, mixed>> */
    abstract public function filterConfig(): array;

    abstract public function reportQuery(): Builder;

    /** @return array<int, ReportColumn> */
    abstract public function reportColumns(): array;

    /** @return array<string, mixed> */
    public function defaultFilters(): array
    {
        return [];
    }

    /**
     * Merge incoming filters over defaults, dropping only null/empty-string scalars
     * (keeps '0' and empty arrays, so a numeric 0 or a cleared multiselect survive).
     *
     * @param  array<string, mixed>  $filters
     */
    public function setFilters(array $filters): static
    {
        $clean = array_filter($filters, static fn ($v): bool => $v !== null && $v !== '');
        $this->filters = array_merge($this->defaultFilters(), $clean);

        return $this;
    }

    /** @return array<string, mixed> */
    public function filters(): array
    {
        return $this->filters;
    }

    public function filterSummary(): string
    {
        return '';
    }

    /** @return array<int, string> */
    public function tableSummaries(): array
    {
        return [];
    }

    public function isPaginated(): bool
    {
        return true;
    }

    /** @return array<int, array{key: string, label: string}> */
    public function columnMeta(): array
    {
        return array_map(
            static fn (ReportColumn $c): array => ['key' => $c->key, 'label' => $c->label],
            $this->reportColumns(),
        );
    }

    /** @return array<int, string> */
    public function reportHeadings(): array
    {
        return array_map(static fn (ReportColumn $c): string => $c->label, $this->reportColumns());
    }

    /** @return array<int, array<int, mixed>> */
    public function reportRows(): array
    {
        $columns = $this->reportColumns();

        return $this->reportQuery()->get()
            ->map(fn (Model $record): array => array_map(
                static fn (ReportColumn $c) => $c->resolve($record),
                $columns,
            ))
            ->all();
    }

    /**
     * Positional rows (from reportRows()) formatted for reading: money columns localized.
     * For the web page and PDFs; xlsx/csv exports keep reportRows() as they are.
     *
     * @param  array<int, array<int, mixed>>|null  $rows
     * @return array<int, array<int, mixed>>
     */
    public function displayRows(?array $rows = null): array
    {
        $columns = array_values($this->reportColumns());

        return array_map(
            static fn (array $row): array => array_map(
                static fn (mixed $value, int $i) => isset($columns[$i]) ? $columns[$i]->display($value) : $value,
                $row,
                array_keys($row),
            ),
            $rows ?? $this->reportRows(),
        );
    }

    /** Paginated positional rows for the on-screen list table, money columns localized. */
    public function paginate(int $perPage): LengthAwarePaginator
    {
        $columns = $this->reportColumns();
        $paginator = $this->reportQuery()->paginate($perPage)->withQueryString();
        $paginator->getCollection()->transform(fn (Model $record): array => array_map(
            static fn (ReportColumn $c) => $c->display($c->resolve($record)),
            $columns,
        ));

        return $paginator;
    }

    /**
     * Column-key => summed value across the FULL result set, for the totals row.
     *
     * @return array<string, float>
     */
    public function totals(): array
    {
        $summaries = $this->tableSummaries();
        if ($summaries === []) {
            return [];
        }

        $records = $this->reportQuery()->get();
        $totals = [];
        foreach ($this->reportColumns() as $column) {
            if (in_array($column->key, $summaries, true)) {
                $totals[$column->key] = (float) $records->sum(fn (Model $r): float => (float) $column->resolve($r));
            }
        }

        return $totals;
    }

    /**
     * totals() formatted for the on-screen totals row (money columns localized).
     *
     * @return array<string, mixed>
     */
    public function displayTotals(): array
    {
        $totals = $this->totals();
        foreach ($this->reportColumns() as $column) {
            if (array_key_exists($column->key, $totals)) {
                $totals[$column->key] = $column->display($totals[$column->key]);
            }
        }

        return $totals;
    }

    public function pdfView(): string
    {
        return 'pdf.reports.layout';
    }

    /** @return array<string, mixed> */
    public function pdfData(): array
    {
        return [
            'title' => static::reportLabel(),
            'headings' => $this->reportHeadings(),
            'rows' => $this->displayRows(),
            'filterSummary' => $this->filterSummary(),
            'companyName' => config('handover.company.name'),
            'generatedAt' => Formats::dateTime(now()),
        ];
    }

    /** The download name without extension: the report title in the current language plus the date. */
    public function fileName(): string
    {
        return Str::slug(static::reportLabel(), '-', app()->getLocale()).'-'.now()->format('Y-m-d');
    }

    public function toPdf(): StreamedResponse
    {
        $pdf = Pdf::loadView($this->pdfView(), $this->pdfData())->setPaper('a4', 'landscape');

        return response()->streamDownload(
            fn () => print ($pdf->output()),
            $this->fileName().'.pdf',
            ['Content-Type' => 'application/pdf'],
        );
    }

    public function toExport(string $format): StreamedResponse
    {
        return app(ReportExportService::class)->download(
            $format,
            $this->fileName(),
            $this->reportHeadings(),
            $this->reportRows(),
        );
    }
}
