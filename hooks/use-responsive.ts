import { useWindowDimensions } from "react-native";

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isTablet = width >= 768;
  const contentMaxWidth = isTablet ? 760 : 600;
  const horizontalPadding = isTablet ? 32 : 20;
  return { width, height, isTablet, contentMaxWidth, horizontalPadding };
}
