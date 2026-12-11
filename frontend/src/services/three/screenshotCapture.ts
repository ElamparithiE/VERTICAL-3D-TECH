import { CameraPresetView } from '../../store/useConfiguratorStore';

export interface SceneSnapshotController {
  captureViews: () => Promise<{
    hero3d: string;
    front: string;
    side: string;
    top: string;
    back: string;
  }>;
  captureCurrentView: () => string | null;
  jumpToView: (view: CameraPresetView) => void;
  zoomBy: (factor: number) => void;
}

let activeController: SceneSnapshotController | null = null;

export function registerSceneController(controller: SceneSnapshotController | null): void {
  activeController = controller;
}

export function getSceneController(): SceneSnapshotController | null {
  return activeController;
}
