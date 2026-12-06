import { Link } from 'react-router-dom';
import AppDownloads from './AppDownloads';

const HomeApp = () => {
  return (
    <section className="bg-black py-24 sm:py-32">
      <div className="container">
        <div className="mx-auto max-w-3xl text-center">
          <p className="section-kicker mb-5">_ a app</p>
          <h2 className="!text-4xl sm:!text-5xl lg:!text-6xl font-extrabold tracking-[-0.03em] leading-[1.05] text-white">
            Descarrega e começa a ver.
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-lg text-white/55 leading-relaxed">
            Windows no computador. Android no telemóvel ou no tablet. O resto
            dos ecrãs fica com instalação guiada.
          </p>
        </div>

        <div className="mx-auto mt-14 max-w-4xl text-left">
          <AppDownloads />
        </div>

        <p className="mt-8 text-center text-sm text-white/40">
          Precisas de ajuda a instalar?{' '}
          <Link to="/app" className="text-white/70 hover:text-white">
            Ver a app
          </Link>
          .
        </p>
      </div>
    </section>
  );
};

export default HomeApp;
