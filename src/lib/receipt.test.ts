import { describe, expect, it } from "vitest";
import { parseFiscalQr, parseReceipt, sum } from "./receipt";

// Real tesseract.js output (bul+eng) for two sample receipts; the photos themselves are not in the repository.
const KAUFLAND = `~~ Кауфланд България воле е
« гр. Сория, ул, Скоп а
YH: BNO15231-0136-0817699 a
Къдрав магданоз 1.69 b
#Нова цена отстъпка в, #
ОТСТЪПКИ 1 Soa
Къдрав магданоз 1.69 ;
post: отстъпка #
OTCTBAKM 1.52-b
Хервиз BP op 1.49 b
оТеТ -- 1.34-р
0,809 x 5.39
HabekoBa наденица 4.36 b
Katy мл. шоколад 15250
ЪБП Имамбаялдъ 5.99 b
"4.000 x 8.00
БЪП Къопоолу 12.00 B
2.000 x 1.49
Ариана 4,5% 1,2n 2.98 b
ОБЩА СУМА 27 |
Е БРОЙ ЛВ“ LS 20.00`;

const LIDL = `Лидл България ЕООД енд КО. КД.
с.Равно поле. ул."3-ти Март" No 1
YH: ENB81126-0021-0000035
Изв. TAS. ВОДА 0,8 1 5759 v
шок. вискв. с MEW 37 в
HOKO СЕЛЕКЦИЯ 7:96 в
МЕЖДИННА СУМА а
ОБЩА СУМА EBPC Г 1277
0000334277 21.04.2024 13:47:57 8 АРТИКУЛА`;

describe("parseReceipt", () => {
  it("reads names, prices and discounts between the header and the total", () => {
    const d = parseReceipt(KAUFLAND);
    expect(d.store).toBe("Кауфланд България воле е");
    expect(d.lines).toEqual([
      { name: "Къдрав магданоз", amount: 1.69 },
      { name: "Къдрав магданоз", amount: 1.69 },
      { name: "Discount", amount: -1.52 },
      { name: "Хервиз BP op", amount: 1.49 },
      { name: "оТеТ", amount: -1.34 },
      { name: "HabekoBa наденица", amount: 4.36 },
      { name: "ЪБП Имамбаялдъ", amount: 5.99 },
      { name: "БЪП Къопоолу", amount: 12.0 },
      { name: "Ариана 4,5% 1,2n", amount: 2.98 },
    ]);
    // "27 |" is not a price: no total, the sum of the lines is used instead.
    expect(d.total).toBeNull();
    expect(sum(d.lines)).toBe(27.34);
  });

  it("reads OCR's ':' as a decimal point and finds the date and time", () => {
    const d = parseReceipt(LIDL);
    expect(d.store).toBe("Лидл България");
    expect(d.lines).toEqual([{ name: "HOKO СЕЛЕКЦИЯ", amount: 7.96 }]);
    expect(d.purchasedAt).toEqual(new Date(2024, 3, 21, 13, 47, 57));
  });

  it("returns an empty draft for text without prices", () => {
    expect(parseReceipt("hello\nworld")).toEqual({ store: "hello", purchasedAt: null, lines: [], total: null });
  });
});

describe("parseFiscalQr", () => {
  it("reads time and total from the fiscal QR code", () => {
    expect(parseFiscalQr("50163508*0000112*2026-01-03*16:44:34*12.37")).toEqual({
      purchasedAt: new Date(2026, 0, 3, 16, 44, 34),
      total: 12.37,
    });
    expect(parseFiscalQr("https://example.com")).toBeNull();
  });
});
