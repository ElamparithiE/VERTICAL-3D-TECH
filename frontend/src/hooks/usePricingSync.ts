import { useEffect, useRef } from 'react';
import { SurfaceId } from '@configurator/shared';
import { pricingApi } from '../services/pricing/pricingApi';
import { useConfiguratorStore } from '../store/useConfiguratorStore';

/**
 * Synchronizes backend dynamic pricing whenever relevant configuration fields change.
 * Debounced to avoid excessive API calls during rapid slider/text/canvas interactions.
 */
export function usePricingSync(): void {
  const config = useConfiguratorStore((s) => s.config);
  const setPricingLoading = useConfiguratorStore((s) => s.setPricingLoading);
  const setPricingResult = useConfiguratorStore((s) => s.setPricingResult);
  const setPricingError = useConfiguratorStore((s) => s.setPricingError);

  const requestCounter = useRef(0);

  const isSurfaceActive = (key: SurfaceId): boolean => {
    if (key === 'backWall') return config.setupType === 'canopy-frame' && config.walls.back !== 'none';
    if (key === 'leftWall')
      return config.setupType === 'canopy-frame' && config.walls.leftSide !== 'none';
    if (key === 'rightWall')
      return config.setupType === 'canopy-frame' && config.walls.rightSide !== 'none';
    if (key === 'frontWall') return config.setupType === 'canopy-frame' && config.walls.front !== 'none';
    return true;
  };

  const customizedSurfaceCount = (Object.keys(config.surfaces) as SurfaceId[]).filter(
    (key) => isSurfaceActive(key) && config.surfaces[key].some((el) => el.visible),
  ).length;

  const hasText =
    config.branding.text.trim().length > 0 ||
    (Object.keys(config.surfaces) as SurfaceId[]).some((key) =>
      config.surfaces[key].some((el) => el.type === 'text' && el.visible && el.text.trim().length > 0),
    );

  const hasLogo =
    config.branding.logo !== null ||
    (Object.keys(config.surfaces) as SurfaceId[]).some((key) =>
      config.surfaces[key].some((el) => el.type === 'image' && el.visible),
    );

  const signature = JSON.stringify({
    productId: config.productId,
    size: config.size,
    setupType: config.setupType,
    walls: config.walls,
    quantity: config.quantity,
    style: config.branding.style,
    hasText,
    hasLogo,
    customizedSurfaceCount,
    customNotesPresent: config.branding.customNotes.trim().length > 0,
  });

  useEffect(() => {
    const currentId = ++requestCounter.current;
    setPricingLoading();

    const timer = window.setTimeout(async () => {
      try {
        const result = await pricingApi.calculate({
          productId: config.productId,
          size: config.size,
          setupType: config.setupType,
          walls: {
            back: config.walls.back,
            leftSide: config.walls.leftSide,
            rightSide: config.walls.rightSide,
            front: config.walls.front,
            printType: config.walls.printType,
          },
          quantity: config.quantity,
          customization: {
            style: config.branding.style,
            hasText,
            hasLogo,
            customizedSurfaceCount,
            customNotesPresent: config.branding.customNotes.trim().length > 0,
          },
        });
        if (currentId === requestCounter.current) {
          setPricingResult(result);
        }
      } catch (err) {
        if (currentId === requestCounter.current) {
          setPricingError(
            err instanceof Error ? err.message : 'Unable to fetch dynamic pricing from server.',
          );
        }
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
}
