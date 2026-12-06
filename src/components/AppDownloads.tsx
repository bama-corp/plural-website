import { Download, Monitor, Smartphone } from 'lucide-react';
import { appDownloads } from '../data/mockData';

const icons = {
  windows: Monitor,
  android: Smartphone,
};

const AppDownloads = () => {
  return (
    <div className="grid border-y border-white/10 lg:grid-cols-2">
      {appDownloads.map((app, index) => {
        const Icon = icons[app.id];
        return (
          <article
            key={app.id}
            className={`py-10 ${
              index > 0
                ? 'border-t border-white/10 lg:border-l lg:border-t-0 lg:pl-12'
                : 'lg:pr-12'
            }`}
          >
            <p className="section-kicker mb-4">_ {app.platform.toLowerCase()}</p>
            <div className="mb-5 flex items-center gap-3">
              <Icon size={22} className="text-white" aria-hidden="true" />
              <h3 className="!text-3xl sm:!text-4xl font-extrabold tracking-[-0.03em] text-white">
                {app.platform}
              </h3>
            </div>
            <p className="text-white/55 leading-relaxed">{app.text}</p>
            <p className="mt-6 font-mono text-sm text-white/40">
              {app.file}
              {app.version ? ` · v${app.version}` : ''}
            </p>
            <a href={app.href} className="btn-primary mt-8 gap-2">
              <Download size={16} aria-hidden="true" />
              Descarregar
            </a>
          </article>
        );
      })}
    </div>
  );
};

export default AppDownloads;
