<?php

namespace Tests\Unit\Import;

use App\Support\Import\RowImportException;
use App\Support\Import\ValueParser;
use DateTimeImmutable;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class ValueParserTest extends TestCase
{
    public function test_dates(): void
    {
        $this->assertSame('2026-03-05', ValueParser::date('05.03.2026'));
        $this->assertSame('2026-03-05', ValueParser::date('5.3.2026'));
        $this->assertSame('2026-03-05', ValueParser::date('2026-03-05'));
        $this->assertSame('2026-03-05', ValueParser::date(new DateTimeImmutable('2026-03-05 13:00')));
        $this->assertNull(ValueParser::date(''));
        $this->assertNull(ValueParser::date(null));
    }

    #[DataProvider('badDates')]
    public function test_invalid_dates_throw(string $value): void
    {
        $this->expectException(RowImportException::class);
        $this->expectExceptionMessage('Invalid date: '.$value.'.');
        ValueParser::date($value);
    }

    public static function badDates(): array
    {
        return [['31.02.2026'], ['2026-13-01'], ['not-a-date'], ['03/05/2026']];
    }

    #[DataProvider('decimals')]
    public function test_decimals(mixed $value, ?string $expected): void
    {
        $this->assertSame($expected, ValueParser::decimal($value));
    }

    public static function decimals(): array
    {
        return [
            ['1.234,50', '1234.50'], ['1,234.50', '1234.50'], ['1234,5', '1234.50'], ['1234', '1234.00'],
            ['1.500', '1500.00'], ['1,234', '1234.00'], ['-1.500', '-1500.00'], ['0,500', '0.50'], ['0.500', '0.50'],
            ["1\u{A0}234,50", '1234.50'], ["1\u{202F}234,50", '1234.50'], ['1 234,50', '1234.50'], ['1,5', '1.50'], ['1.5', '1.50'], ['12,34', '12.34'], ['1234.567', '1234.57'],
            ['999.50', '999.50'], [' 12 ', '12.00'], ['-3,5', '-3.50'], [42, '42.00'], [12.5, '12.50'],
            ['', null], [null, null],
        ];
    }

    public function test_number_cells_skip_the_thousands_rule(): void
    {
        // An xlsx number cell is a float/int; only typed text may group thousands.
        $this->assertContains(ValueParser::decimal(12.075), ['12.07', '12.08']);
        $this->assertContains(ValueParser::decimal(2.495), ['2.49', '2.50']);
        $this->assertSame('1500.00', ValueParser::decimal(1500));
        $this->assertSame('1500.00', ValueParser::decimal(1500.0));
        $this->assertSame(12, ValueParser::integer(12.0));
        $this->assertSame('12.075', ValueParser::text(12.075));
        $this->assertSame('1500', ValueParser::text(1500.0));
    }

    public function test_messages_name_the_column(): void
    {
        $cases = [
            'Invalid date in expiration_date: 31.02.2026.' => fn () => ValueParser::date('31.02.2026', 'expiration_date'),
            'Invalid number in purchase_cost: abc.' => fn () => ValueParser::decimal('abc', 'purchase_cost'),
            'Invalid whole number in qty: 1.5.' => fn () => ValueParser::integer('1.5', 'qty'),
            'Invalid whole number in qty: 2.5.' => fn () => ValueParser::integer(2.5, 'qty'),
            'Invalid yes/no value in requestable: vielleicht.' => fn () => ValueParser::boolean('vielleicht', 'requestable'),
        ];
        foreach ($cases as $message => $parse) {
            try {
                $parse();
                $this->fail("No exception for: {$message}");
            } catch (RowImportException $e) {
                $this->assertSame($message, $e->getMessage());
            }
        }
    }

    public function test_bad_decimal_throws(): void
    {
        $this->expectException(RowImportException::class);
        ValueParser::decimal('abc');
    }

    public function test_integers(): void
    {
        $this->assertSame(5, ValueParser::integer('5'));
        $this->assertSame(5, ValueParser::integer(' 5 '));
        $this->assertSame(7, ValueParser::integer(7));
        $this->assertNull(ValueParser::integer(''));
        $this->assertNull(ValueParser::integer(null));
    }

    #[DataProvider('badIntegers')]
    public function test_bad_integers_throw(mixed $value): void
    {
        $this->expectException(RowImportException::class);
        ValueParser::integer($value);
    }

    public static function badIntegers(): array
    {
        return [['1.5'], ['abc'], [2.5]];
    }

    #[DataProvider('booleans')]
    public function test_booleans(mixed $value, bool $expected): void
    {
        $this->assertSame($expected, ValueParser::boolean($value));
    }

    public static function booleans(): array
    {
        return [
            ['yes', true], ['Yes', true], ['ja', true], ['JA', true], ['true', true], ['1', true], ['x', true], ['X', true], [1, true], [true, true],
            ['no', false], ['nein', false], ['false', false], ['0', false], ['', false], [null, false], [' ', false], [0, false], [false, false],
        ];
    }

    public function test_unknown_boolean_word_throws(): void
    {
        $this->expectException(RowImportException::class);
        ValueParser::boolean('vielleicht');
    }

    public function test_text(): void
    {
        $this->assertSame('Ada', ValueParser::text('  Ada '));
        $this->assertNull(ValueParser::text('   '));
        $this->assertNull(ValueParser::text(null));
        $this->assertSame('42', ValueParser::text(42));
        $this->assertSame('42', ValueParser::text(42.0));
        $this->assertSame('Müller', ValueParser::text("\u{A0}Müller\u{A0} "));
        $this->assertNull(ValueParser::text("\u{A0}\u{A0}"));
        $this->assertSame('à', ValueParser::text('à'));
    }
}
