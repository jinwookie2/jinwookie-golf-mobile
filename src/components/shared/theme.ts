import { createContext, useContext } from "react";
export const dark = {
  background: "#101f1b",
  text: "#ecf6e8",
  card: "#172b23",
  primary: "#a9dfad",
  onPrimary: "#172b23",
  secondary: "#304539",
  muted: "#b9ccbf",
  border: "#4a6554",
  warning: "#ffcf87",
  placeholder: "#a2b9ae",
  stripe: "#1d342b",
  selected: "#345d46",
  trail: "#112d24",
  pin: "#ff849c",
  end: "#7acfff",
  start: "#ffce86",
};
export type Palette = typeof dark;
export const light: Palette = {
  background: "#f7f5ed",
  text: "#172c23",
  card: "#fffdf7",
  primary: "#23563e",
  onPrimary: "#fffdf7",
  secondary: "#e8eee3",
  muted: "#516458",
  border: "#cdd6c8",
  warning: "#92400e",
  placeholder: "#5b6d61",
  stripe: "#f0f3ea",
  selected: "#c5dfc7",
  trail: "#eff3e8",
  pin: "#ae1644",
  end: "#01659f",
  start: "#a85a00",
};
export const Theme = createContext(dark);
export const useColors = () => useContext(Theme);
export function themed<T>(create: (colors: Palette) => T) {
  const day = create(light),
    night = create(dark);
  return function useStyles() {
    return useColors() === light ? day : night;
  };
}
