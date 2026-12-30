// Sample data for local design preview only (VITE_DEMO_MODE=true).
// The ten January notes below follow the brief's examples; the real yearbook
// reads its notes from the private Google Sheet through /api/notes.

export const SAMPLE_NOTES = [
  { date: '2026-01-01', note: 'MilesWithMe! Run 20,26', title: 'The First Kilometers' },
  { date: '2026-01-02', note: 'Sepi kerjaan, jumatan aman ga di luar' },
  { date: '2026-01-03', note: 'Lari pagi agak kesiangan diakhiri stride 4x aman' },
  { date: '2026-01-04', note: 'LSD 9 pace 5.30 aman aja, sarapan soto, pulang tidur', title: 'Slow Sunday Miles' },
  { date: '2026-01-05', note: 'Diajak WFC tapi bilang tidak, kerja di rumah' },
  { date: '2026-01-06', note: '7K before office run, hanya ada daily dan sedikit pekerjaan' },
  { date: '2026-01-07', note: 'Recovery run 5K pelan, badan enak, malam baca buku sebentar' },
  { date: '2026-01-08', note: 'Kerjaan mulai ramai, lembur sampai magrib, pulang langsung tidur' },
  { date: '2026-01-09', note: 'Interval 6x400 di track, capek tapi puas, kopi sore sama temen' },
  { date: '2026-01-10', note: 'Weekend santai, bersih-bersih kamar, masak mie, nonton film lama', title: 'A Quiet Saturday' },
];

export const SAMPLE_STORIES = {
  1: {
    title: 'Finding My Rhythm',
    narrative:
      'January opened with a 20,26 run and found its rhythm in motion — a 9K LSD at 5.30 pace, morning runs that sometimes started late, strides, 6x400 intervals, a slow 5K recovery, and 7K before the office. Between the kilometers sat quiet workdays, home-office days, a busier week that ended in an early night, and a weekend of cleaning, cooking, and an old film. Nothing flashy — just ordinary days, written down.',
    memorableMoments: [
      'Jan 1 — MilesWithMe! Run 20,26',
      'Jan 4 — LSD 9 pace 5.30, soto for breakfast, then back to sleep',
      'Jan 9 — 6x400 intervals at the track, tired but satisfied, coffee in the afternoon with a friend',
    ],
    recurringThemes: ['Morning runs', 'Work from home', 'Quiet weekends'],
    highlight: { date: '2026-01-01', text: 'MilesWithMe! Run 20,26' },
  },
};
