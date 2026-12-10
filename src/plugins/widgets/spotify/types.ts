export type Data = {
  style: "card" | "pill" | "minimal" | "mond" | "monstercat" | "caption";
  hideWhenIdle: boolean;
  showControls: boolean;
  showProgress: boolean;
  /** Album art next to the caption (caption style; default on). */
  showArt?: boolean;
};

export const defaultData: Data = {
  style: "card",
  hideWhenIdle: false,
  showControls: true,
  showProgress: true,
};
