import colour from "./colour";
import giphy from "./giphy";
import gradient from "./gradient";
import image from "./image";
import unsplash from "./unsplash";
import letterboxd from "./letterboxd";
import spotify from "./spotify";
import places from "./places";
import discover from "./discover";

export const backgroundConfigs = [
  colour,
  giphy,
  gradient,
  image,
  unsplash,
  letterboxd,
  spotify,
  places,
  discover,
];

backgroundConfigs.sort((a, b) => a.name.localeCompare(b.name));
