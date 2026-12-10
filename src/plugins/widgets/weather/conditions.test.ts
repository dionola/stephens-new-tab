import { describeWeather, weatherSentence } from "./conditions";

describe("weather sentence", () => {
  it("describes codes plainly", () => {
    expect(describeWeather(0)).toBe("Clear skies");
    expect(describeWeather(0, true)).toBe("Clear night");
    expect(describeWeather(63)).toBe("Rain");
    expect(describeWeather(95)).toBe("Thunderstorms");
  });

  it("reads as one sentence, mentioning feels-like only when it differs", () => {
    expect(weatherSentence({ weatherCode: 61, temperature: 7.4, apparentTemperature: 3.2 }, "London", 14)).toBe(
      "Light rain and 7° in London, feels like 3°.",
    );
    expect(weatherSentence({ weatherCode: 3, temperature: 12, apparentTemperature: 11 }, undefined, 14)).toBe("Overcast and 12°.");
    expect(weatherSentence({ weatherCode: 0, temperature: 4, apparentTemperature: 4 }, undefined, 23)).toBe("Clear night and 4°.");
  });
});
