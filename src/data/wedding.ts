export interface WeddingEvent {
  id: 'sakramen' | 'resepsi';
  title: string;
  actLabel: string;
  dayDate: string;
  timeDisplay: string;
  venue: string;
  address: string;
  mapsUrl: string;
  icsPath: string;
  googleCalendarUrl: string;
  theme: 'ivory' | 'burgundy';
}

export interface PortraitEntry {
  id: string;
  src: 'standing' | 'seated' | 'seated-sepia';
  alt: string;
  caption?: string;
}

export const WEDDING = {
  shortNames: 'Maria & Chris',
  monogram: 'M & C',
  dateDisplay: 'Senin, 8 Februari 2027',
  dateStacked: ['08', '02', '2027'] as const,
  locationShort: 'Gianyar, Bali',
  /** Start of Sakramen Perkawinan in WITA (UTC+8 / Asia/Makassar) */
  countdownTargetIso: '2027-02-08T11:00:00+08:00',
  openingVerse:
    'Dengan penuh sukacita dan rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri sakramen perkawinan dan resepsi pernikahan putra dan putri kami:',
  closingVerse:
    'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu kepada kedua mempelai.',
  bride: {
    fullName: 'Maria Jayanti Ginting',
    nickname: 'Maria',
    lineageLabel: 'Putri kedua dari',
    father: 'Bapak Alfonsus Marwoto Ginting',
    mother: 'Ibu Rosa Margaretha',
  },
  groom: {
    fullName: 'Christopher Pelayo Harsamto',
    nickname: 'Chris',
    lineageLabel: 'Putra pertama dari',
    father: 'Bapak David Harsamto',
    mother: 'Ibu Ni Nyoman Veronica Candra',
  },
  families: [
    {
      label: 'Keluarga Besar',
      father: 'Bapak Alfonsus Marwoto Ginting',
      mother: 'Ibu Rosa Margaretha',
    },
    {
      label: 'Keluarga Besar',
      father: 'Bapak David Harsamto',
      mother: 'Ibu Ni Nyoman Veronica Candra',
    },
  ],
  events: [
    {
      id: 'sakramen',
      actLabel: 'Babak Pagi',
      title: 'Sakramen Perkawinan',
      dayDate: 'Senin, 8 Februari 2027',
      timeDisplay: '11.00 WITA',
      venue: 'Gereja Santa Maria Ratu Rosari, Gianyar',
      address:
        'Jl. Mulawarman No.92A, Abianbase, Kec. Gianyar, Kabupaten Gianyar, Bali 80515',
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Gereja+Santa+Maria+Ratu+Rosari+Jl.+Mulawarman+No.92A+Abianbase+Gianyar+Bali+80515',
      icsPath: '/calendar/sakramen.ics',
      googleCalendarUrl:
        'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Sakramen+Perkawinan+Maria+%26+Chris&dates=20270208T030000Z/20270208T050000Z&details=Sakramen+Perkawinan+Maria+Jayanti+Ginting+%26+Christopher+Pelayo+Harsamto&location=Gereja+Santa+Maria+Ratu+Rosari,+Jl.+Mulawarman+No.92A,+Abianbase,+Gianyar,+Bali+80515',
      theme: 'ivory',
    },
    {
      id: 'resepsi',
      actLabel: 'Babak Malam',
      title: 'Resepsi Pernikahan',
      dayDate: 'Senin, 8 Februari 2027',
      timeDisplay: '18.00 – 21.00 WITA',
      venue: 'Taman Prakerti Bhuana',
      address: 'Jl. Gn. Agung No. 168, Beng, Kec. Gianyar, Kab. Gianyar, Bali',
      mapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Taman+Prakerti+Bhuana+Jl.+Gn.+Agung+No.+168+Beng+Gianyar+Bali',
      icsPath: '/calendar/resepsi.ics',
      googleCalendarUrl:
        'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Resepsi+Pernikahan+Maria+%26+Chris&dates=20270208T100000Z/20270208T130000Z&details=Resepsi+Pernikahan+Maria+Jayanti+Ginting+%26+Christopher+Pelayo+Harsamto&location=Taman+Prakerti+Bhuana,+Jl.+Gn.+Agung+No.+168,+Beng,+Gianyar,+Bali',
      theme: 'burgundy',
    },
  ] satisfies WeddingEvent[],
  /** Drop additional pre-wedding photos here in the future */
  portraits: [
    {
      id: 'opening-standing',
      src: 'standing',
      alt: 'Potret Maria Jayanti Ginting dan Christopher Pelayo Harsamto mengenakan kebaya emas dan batik hitam emas',
    },
    {
      id: 'couple-seated',
      src: 'seated',
      alt: 'Potret duduk Maria dan Chris di depan tirai marun berhias bunga',
    },
  ] satisfies PortraitEntry[],
  chapters: [
    { id: 'sampul-dalam', label: 'SAMPUL' },
    { id: 'mempelai', label: 'MEMPELAI' },
    { id: 'acara', label: 'ACARA' },
    { id: 'rsvp', label: 'RSVP' },
  ],
} as const;
