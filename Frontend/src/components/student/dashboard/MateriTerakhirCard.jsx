
// src/components/student/dashboard/MateriTerakhirCard.jsx

import { Link } from 'react-router-dom';
import EmptyState from './Emptystate.jsx';
import ProgressBar from './ProgressBar.jsx';
import SectionCard from './SectionCard.jsx';
import ComingSoon from '../../common/ComingSoon.jsx';
import { FEATURES } from '../../../config/features.js';
import { ASET } from './Assets.js';
import {
  persenBelajar,
  formatPersen,
  warnaSemester,
} from './helpers.js';
import {
  BookIcon,
  DocumentIcon,
} from '../StudentIcons.jsx';

const JUMLAH_TAMPIL = 3;

export default function MateriTerakhirCard({
  items = [],
  loading = false,
}) {
  const fiturAktif =
    FEATURES.PENCATATAN_PROGRES &&
    FEATURES.PROGRESS_BAR;

  let isi;

  if (!fiturAktif) {
    isi = (
      <ComingSoon
        judul="Riwayat Belajar"
        pesan="Fitur riwayat materi dan progres membaca akan segera tersedia."
        compact
      />
    );
  } else if (loading) {
    isi = (
      <div className="sd-list">
        {Array.from(
          { length: JUMLAH_TAMPIL },
          (_, index) => (
            <div
              key={index}
              className="sd-inner sd-list-item sd-loading"
              aria-hidden="true"
            />
          )
        )}
      </div>
    );
  } else if (items.length === 0) {
    isi = (
      <div className="sd-inner sd-empty-box">
        <EmptyState
          layout="vertical"
          art={ASET.maskotMateri}
          artClass="sd-art--materi"
          title="Belum ada materi yang dibaca"
          desc="Materi yang terakhir kamu baca akan muncul di sini."
        />
      </div>
    );
  } else {
    isi = (
      <div className="sd-list">
        {items.slice(0, JUMLAH_TAMPIL).map((materi) => {
          const persen = persenBelajar(materi);

          return (
            <Link
              key={materi.id}
              className="sd-inner sd-list-item"
              to={`/materi/${materi.id}`}
            >
              <span className="sd-thumb sd-thumb--sm">
                <DocumentIcon />
              </span>

              <span className="sd-list-info">
                <span className="sd-list-head">
                  <span
                    className="sd-list-title"
                    title={materi.judul}
                  >
                    {materi.judul}
                  </span>

                  <span
                    className="sd-badge"
                    style={{
                      background: warnaSemester(materi.semester),
                    }}
                  >
                    Semester {materi.semester}
                  </span>
                </span>

                <span
                  className="sd-list-sub sd-ellipsis"
                  title={materi.mata_kuliah}
                >
                  {materi.mata_kuliah}
                </span>

                <span className="sd-progress-row">
                  <ProgressBar value={persen} />

                  <span className="sd-progress-label">
                    {formatPersen(persen)}%
                  </span>
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <SectionCard
      className="sd-card--materi"
      icon={<BookIcon />}
      title="Materi Terakhir Dibaca"
      action={<Link to="/materi">Lihat semua</Link>}
      busy={fiturAktif && loading}
    >
      {isi}
    </SectionCard>
  );
}
