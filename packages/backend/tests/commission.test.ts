import { expect, test } from "vitest";
import {
	commissionLeft,
	commissionOn,
	earnedOver,
	formatMoney,
	formatPrice,
	newCode,
	paidBeforeTax,
	parseCode,
	parseEmail,
	rateFor,
} from "../convex/lib/commission";

test("30% for six months, 15% for the next six, then 5% for good", () => {
	expect([1, 6, 7, 12, 13, 240].map(rateFor)).toEqual([30, 30, 15, 15, 5, 5]);
	expect(commissionOn(900, 1)).toBe(270);
	expect(commissionOn(1800, 2)).toBe(540);
	expect(commissionOn(1800, 7)).toBe(270);
	expect(commissionOn(1800, 13)).toBe(90);
	expect(earnedOver(6)).toBe(270 + 5 * 540);
	expect(earnedOver(12)).toBe(earnedOver(6) + 6 * 270);
});

test("commission is on what was paid, without tax or credit", () => {
	const at = (paid: number, total: number, totalBeforeTax: number) =>
		paidBeforeTax({ paid, total, totalBeforeTax });
	expect(at(1800, 1800, 1800)).toBe(1800);
	expect(at(1944, 1944, 1800)).toBe(1800);
	// Half came from a customer balance.
	expect(at(900, 1800, 1800)).toBe(900);
	expect(at(0, 0, 0)).toBe(0);
	expect(at(0, 1800, 1800)).toBe(0);
});

test("a refund takes its share and a dispute takes all of it", () => {
	const left = (refunded: number, disputed = false) =>
		commissionLeft({ commission: 540, refunded, disputed });
	expect(left(0)).toBe(540);
	expect(left(0.5)).toBe(270);
	expect(left(1)).toBe(0);
	expect(left(0, true)).toBe(0);
});

test("codes read well and survive odd names", () => {
	expect(newCode("Aïsha binti Omar")).toMatch(/^aisha-[a-z2-9]{5}$/);
	expect(newCode("小明")).toMatch(/^[a-z2-9]{5}$/);
	expect(newCode(undefined)).toMatch(/^[a-z2-9]{5}$/);
	for (const name of ["Aïsha", "小明", "x".repeat(80), undefined]) {
		const code = newCode(name);
		expect(parseCode(` ${code.toUpperCase()} `)).toBe(code);
	}
	expect(parseCode("../settings")).toBeNull();
});

test("an address can't be a spreadsheet formula", () => {
	expect(parseEmail(" Me@Example.com ")).toBe("me@example.com");
	for (const bad of [
		"=1+1@x.com",
		"+a@x.com",
		"a@x",
		'a"@x.com',
		"a,b@x.com",
	]) {
		expect(parseEmail(bad)).toBeNull();
	}
});

test("money", () => {
	expect(formatMoney(270)).toBe("$2.70");
	expect(formatMoney(1800)).toBe("$18.00");
	expect(formatPrice(1800)).toBe("$18");
	expect(formatMoney(-540)).toBe("-$5.40");
});
