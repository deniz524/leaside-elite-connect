import { Platform, useWindowDimensions } from 'react-native';

// True when running in the browser on a desktop-class viewport.
// Below this width we fall back to the existing mobile tab layout.
export const WEB_DESKTOP_MIN_WIDTH = 960;

export function useIsWebDesktop(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= WEB_DESKTOP_MIN_WIDTH;
}
