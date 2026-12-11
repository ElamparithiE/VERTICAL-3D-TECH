import { useSearchParams } from 'react-router-dom';
import { ConfiguratorShell } from '../components/configurator/ConfiguratorShell';

export function EmbedPage() {
  const [params] = useSearchParams();
  const origin = params.get('origin');
  const heightParam = params.get('height');
  const minHeight = heightParam && /^\d+$/.test(heightParam) ? `${heightParam}px` : '100vh';

  return (
    <div style={{ minHeight }} className="w-full overflow-x-hidden bg-slate-50">
      <ConfiguratorShell embedMode embedParentOrigin={origin} />
    </div>
  );
}
