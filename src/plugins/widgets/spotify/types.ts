export type Data = {
  style: "card" | "pill" | "minimal";
  hideWhenIdle: boolean;
  showControls: boolean;
  showProgress: boolean;
};

export const defaultData: Data = {
  style: "card",
  hideWhenIdle: false,
  showControls: true,
  showProgress: true,
};
