import { useCallback, useEffect, useMemo } from 'react';
import {
  EmbedInboundMessage,
  EmbedOutboundEventType,
  EmbedOutboundMessage,
  configurationDataSchema,
} from '@configurator/shared';
import { useConfiguratorStore } from '../store/useConfiguratorStore';

function parseAllowedOrigins(): string[] {
  const fromEnv = (import.meta.env.VITE_ALLOWED_EMBED_ORIGINS as string | undefined) ?? '';
  const list = fromEnv
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (typeof window !== 'undefined' && !list.includes(window.location.origin)) {
    list.push(window.location.origin);
  }
  return list;
}

export function useEmbedMessaging(enabled: boolean, explicitParentOrigin?: string | null) {
  const config = useConfiguratorStore((s) => s.config);
  const setCameraView = useConfiguratorStore((s) => s.setCameraView);
  const setActiveSurface = useConfiguratorStore((s) => s.setActiveSurface);
  const loadConfiguration = useConfiguratorStore((s) => s.loadConfiguration);

  const allowedOrigins = useMemo(() => {
    const origins = parseAllowedOrigins();
    if (explicitParentOrigin && /^https?:\/\/[^/]+$/.test(explicitParentOrigin)) {
      if (!origins.includes(explicitParentOrigin)) {
        origins.push(explicitParentOrigin);
      }
    }
    return origins;
  }, [explicitParentOrigin]);

  const targetOrigin = useMemo(() => {
    if (explicitParentOrigin && allowedOrigins.includes(explicitParentOrigin)) {
      return explicitParentOrigin;
    }
    if (typeof document !== 'undefined' && document.referrer) {
      try {
        const refOrigin = new URL(document.referrer).origin;
        if (allowedOrigins.includes(refOrigin)) {
          return refOrigin;
        }
      } catch {
        // Ignore malformed referrer
      }
    }
    return typeof window !== 'undefined' ? window.location.origin : '';
  }, [allowedOrigins, explicitParentOrigin]);

  const emitEvent = useCallback(
    <T,>(type: EmbedOutboundEventType, payload: T) => {
      if (!enabled || typeof window === 'undefined' || window.parent === window) return;
      if (!targetOrigin) return;

      const message: EmbedOutboundMessage<T> = {
        source: 'canopy-3d-configurator',
        type,
        payload,
        timestamp: new Date().toISOString(),
      };
      window.parent.postMessage(message, targetOrigin);
    },
    [enabled, targetOrigin],
  );

  // Ready handshake
  useEffect(() => {
    if (!enabled) return;
    emitEvent('CONFIGURATOR_READY', {
      productId: config.productId,
      configurationId: config.id,
      allowedTargetOrigin: targetOrigin,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  // Configuration updates
  useEffect(() => {
    if (!enabled) return;
    emitEvent('CONFIGURATION_UPDATED', {
      configurationId: config.id,
      size: config.size,
      setupType: config.setupType,
      walls: config.walls,
      quantity: config.quantity,
      colors: config.colors,
      style: config.branding.style,
      text: config.branding.text,
    });
  }, [
    enabled,
    emitEvent,
    config.id,
    config.size,
    config.setupType,
    config.walls,
    config.quantity,
    config.colors,
    config.branding.style,
    config.branding.text,
  ]);

  // Price updates
  useEffect(() => {
    if (!enabled) return;
    emitEvent('PRICE_UPDATED', config.pricing);
  }, [enabled, emitEvent, config.pricing]);

  // Inbound validated postMessage commands
  useEffect(() => {
    if (!enabled) return;

    const handleMessage = (event: MessageEvent) => {
      if (!allowedOrigins.includes(event.origin)) {
        return;
      }
      const data = event.data as Partial<EmbedInboundMessage> | null;
      if (!data || data.target !== 'canopy-3d-configurator' || !data.type) {
        return;
      }

      if (data.type === 'SET_VIEW' && data.payload?.view) {
        setCameraView(data.payload.view);
      } else if (data.type === 'SET_SURFACE' && data.payload?.surface) {
        setActiveSurface(data.payload.surface);
      } else if (data.type === 'LOAD_CONFIGURATION' && data.payload?.configuration) {
        const parsed = configurationDataSchema.safeParse(data.payload.configuration);
        if (parsed.success) {
          loadConfiguration(parsed.data);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [enabled, allowedOrigins, setCameraView, setActiveSurface, loadConfiguration]);

  return { emitEvent, targetOrigin, allowedOrigins };
}
