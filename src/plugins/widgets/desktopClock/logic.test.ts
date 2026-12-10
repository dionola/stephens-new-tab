import { ampm, clock, greeting, mondDate, timeInWords } from "./logic";

const at = (h: number, m: number) => new Date(2026, 8, 14, h, m);

describe("desktop clock", () => {
  it("formats 12/24 hour clocks", () => {
    expect(clock(at(0, 5), true)).toBe("12:05");
    expect(clock(at(13, 7), true)).toBe("1:07");
    expect(clock(at(13, 7), false)).toBe("13:07");
    expect(ampm(at(11, 59))).toBe("AM");
    expect(ampm(at(12, 0))).toBe("PM");
  });

  it("uses the Mond date format", () => {
    expect(mondDate(at(9, 0), "en-GB")).toBe("14  September,  2026.");
  });

  it("greets by time of day", () => {
    expect(greeting(at(8, 0), "")).toBe("Good morning");
    expect(greeting(at(15, 0), "Sam")).toBe("Good afternoon, Sam");
    expect(greeting(at(21, 0), "")).toBe("Good evening");
    expect(greeting(at(2, 0), "")).toBe("Good night");
  });

  it("says the time in words", () => {
    expect(timeInWords(at(15, 15))).toBe("it's quarter past three");
    expect(timeInWords(at(15, 29))).toBe("it's half past three");
    expect(timeInWords(at(15, 44))).toBe("it's quarter to four");
    expect(timeInWords(at(15, 36))).toBe("it's twenty five to four");
    expect(timeInWords(at(11, 58))).toBe("it's noon");
    expect(timeInWords(at(0, 1))).toBe("it's midnight");
    expect(timeInWords(at(23, 50))).toBe("it's ten to twelve");
    expect(timeInWords(at(7, 0))).toBe("it's seven o'clock");
  });
});
