import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useIntersectionObserver } from '../hooks/useIntersectionObserver';
import AppDownloads from './AppDownloads';

const notes = [
  {
    title: 'Windows',
    text: 'Abre o instalador .exe e segue os passos. Se o Windows pedir confirmação, escolhe Executar mesmo assim.',
  },
  {
    title: 'Android',
    text: 'Descarrega o .apk e instala. Se o telemóvel pedir, permite instalações de fontes desconhecidas só para este ficheiro.',
  },
  {
    title: 'Outros ecrãs',
    text: 'Smart TV, Fire Stick, iOS e Android Box ficam com instalação guiada no WhatsApp.',
  },
];

const DownloadApp = () => {
  const { ref, hasIntersected } = useIntersectionObserver();

  return (
    <section id="app" className="py-20 sm:py-28 bg-black">
      <div className="container">
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 16 }}
          animate={hasIntersected ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          className="mx-auto max-w-4xl"
        >
          <p className="section-kicker mb-5">{'{ APP }'} _</p>
          <h1 className="!text-[clamp(2.5rem,6vw,5.5rem)] font-extrabold leading-[0.92] tracking-[-0.04em] text-white">
            A app. <span className="italic font-light">Descarrega e vê.</span>
          </h1>
          <p className="mt-8 max-w-2xl text-lg sm:text-xl text-white/55 font-light leading-relaxed">
            Windows e Android, no teu ritmo. No resto dos ecrãs a equipa
            instala contigo.
          </p>
        </motion.div>

        <div className="mx-auto mt-16 sm:mt-20 max-w-4xl">
          <AppDownloads />
        </div>

        <div className="mx-auto mt-20 sm:mt-28 grid max-w-4xl gap-10 sm:grid-cols-3">
          {notes.map(note => (
            <div key={note.title}>
              <p className="text-xs uppercase tracking-[0.2em] text-white/40">
                {note.title}
              </p>
              <p className="mt-3 text-sm text-white/55 leading-relaxed">
                {note.text}
              </p>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-20 sm:mt-28 max-w-4xl flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
          <div>
            <p className="section-kicker mb-4">_ suporte</p>
            <h2 className="!text-3xl sm:!text-4xl font-extrabold tracking-[-0.03em] text-white">
              Travou na instalação?
            </h2>
            <p className="mt-3 max-w-md text-white/50">
              Diz o dispositivo. A equipa trata no WhatsApp.
            </p>
          </div>
          <Link to="/suporte" className="btn-ghost shrink-0 text-center">
            Ir ao suporte
          </Link>
        </div>
      </div>
    </section>
  );
};

export default DownloadApp;
