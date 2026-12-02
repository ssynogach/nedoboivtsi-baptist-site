(() => {
  'use strict';

  const translations = {
    en: {
      navHome: 'Home', navChurch: 'Our church', navNextStep: 'Next step', navContact: 'Contact',
      missionEyebrow: 'Our mission', missionMotto: 'LOVE GOD. PROCLAIM CHRIST. SERVE PEOPLE.', missionText: 'Our mission is to glorify God, proclaim the Gospel of Jesus Christ, help people come to personal faith in Him, grow spiritually and live according to God’s Word. We seek to show Christ’s love through service in the church, family and society.', aboutFaithLink: 'What we believe',
      nextEyebrow: 'Next step', nextTitle: 'Your next step towards God', nextIntro: 'Whatever your age, life experience or spiritual background, our church doors are open to you. We are ready to help you learn about God, find answers to spiritual questions and grow in faith.', nextReadMore: 'Explore your next step', nextFaith: 'Repentance and faith', nextBaptism: 'Preparing for baptism', nextMembership: 'Join the church community', nextFamily: 'Marriage and family', nextConversation: 'Talk to a pastor',
      homeReturn: 'Back to home',
      brandSub: 'House of prayer', navAbout: 'About', navHistory: 'History', navSchedule: 'Schedule', navMinistries: 'Ministries', navSermons: 'Sermons', navPrayer: 'Prayer', navDonate: 'Give',
      heroEyebrow: 'Evangelical Baptist Church', heroTitle: 'A place of faith, fellowship and service', heroLead: 'Join us as we learn about God, grow through His Word and care for one another.', heroFirst: 'I am visiting for the first time', heroSchedule: 'Service times', heroWatch: 'Watch online', addressShort: '16-A Kyivska St, Nedoboivtsi', heroMark: 'You are welcome',
      stripSunday: 'Every Sunday', stripMorning: 'morning service', stripWinter: 'Winter time', stripSundayEvening: 'Sunday evening', stripOnline: 'Online', stripBroadcasts: 'live broadcasts',
      aboutEyebrow: 'Our community', aboutTitle: 'A church where everyone can hear God’s Word', aboutText: 'We are an Evangelical Baptist community in Nedoboivtsi. We worship together, teach children and young people, support families and serve people who need care.', aboutLink: 'Visiting for the first time?', aboutLinkHint: 'See what to expect before you arrive',
      historyEyebrow: '1925–2025 · Our history', historyTitle: 'One hundred years of faith through every trial', historyText: 'The first known gathering of believers in Nedoboivtsi took place on 22 September 1924 in the home of Oleksii Kozar. In autumn 1925, the first ten believers were baptised, and the community regards that year as the beginning of the local church.', historyTextSecond: 'Through persecution, restrictions and wartime, the church preserved its faith and developed ministries for children, young people, families and people in need. Today the community continues to preach God’s Word, serve its neighbours and preserve the memory of earlier generations.', historyBookLink: 'The full church history', historyVideoLink: 'Watch the video history', historyBookSoon: 'The complete digital edition is being prepared for publication', historyVideosTitle: 'See the story with your own eyes', historyVideosText: 'Documentary accounts featuring archive photographs, eyewitness voices and scenes from the life of the community.',
      pastorsEyebrow: 'Church leadership', pastorsTitle: 'Pastors of the community', pastorsIntro: 'Together they provide spiritual care, preach God’s Word and serve the community.', seniorPastor: 'Senior pastor', pastorRole: 'Pastor',
      scheduleEyebrow: 'Worship services', scheduleTitle: 'Weekly schedule', scheduleNote: 'Evening service times change between winter and summer schedules.', winterCurrent: 'Winter schedule · current', summerSchedule: 'Summer schedule', thursday: 'Thursday', saturday: 'Saturday', sundayMorning: 'Sunday morning', sundayEvening: 'Sunday evening',
      visitEyebrow: 'Your first visit', visitTitle: 'Is this your first visit?', visitText: 'Call before you arrive. Someone will meet you, help you find your way and help you find a comfortable seat in the hall.', visitCall: 'Call: +38 066 573 97 33', visitLink: 'Open directions', visitRegistrationTitle: 'No registration', visitRegistrationText: 'You can simply come — advance registration is not required.', visitDurationTitle: 'About 2 hours', visitDurationText: 'This is the usual length of the Sunday service.', visitClothingTitle: 'Clothing', visitClothingText: 'People usually choose modest, neat clothing. Most importantly, feel comfortable coming.', visitChildrenTitle: 'For children', visitChildrenText: 'Before the service, speak to a pastor about helping your child join Sunday school.', visitParkingTitle: 'Spacious parking', visitParkingText: 'There is plenty of parking beside the House of Prayer.',
      ministriesEyebrow: 'Serving together', ministriesTitle: 'Church life throughout the week', minChildren: 'Children’s ministry', minChildrenText: 'Sunday school and children’s choir.', minYouth: 'Youth ministry', minYouthText: 'Fellowship, study, Bible discussion and choir.', minFamily: 'Family ministry', minFamilyText: 'Family meetings and family choir.', minPreachers: 'Preacher training', minPreachersText: 'Preparation and spiritual growth for ministers.', minMedia: 'Audio and media', minMediaText: 'Live broadcasts and a sermon archive.', minChoir: 'Main choir', minChoirText: 'Music ministry during worship services.', minMercy: 'Mercy ministry', minMercyText: 'Visiting older and sick people, shelters and children’s homes.', minOrchestra: 'Brass orchestra', minOrchestraText: 'An important part of our church history until 2022.',
      sermonVisual: 'Sermons and live broadcasts', sermonsEyebrow: 'Watch online', sermonsTitle: 'God’s Word for those who are far away, too', sermonsText: 'The church YouTube channel carries live services and an archive of sermons.', studioText: 'We are completing a new media studio. More information and a dedicated link will be added soon.', sermonsButton: 'Open YouTube channel',
      prayerEyebrow: 'Prayer support', prayerTitle: 'We are ready to pray with you', prayerText: 'Send a request so our church ministers can support you in prayer.', formName: 'Your name (optional)', formRequest: 'Prayer request', formConfidential: 'Please keep this confidential', formSubmit: 'Send request',
      donateEyebrow: 'Support the ministry', donateTitle: 'Voluntary giving', donateIntro: 'Donations support the church’s statutory ministry. This website does not receive or store bank-card details.', bankUkraine: 'Ukrainian hryvnia', bankEuro: 'Euro', bankDollar: 'US dollar', churchCard: 'PrivatBank church card', copy: 'Copy', donationQuestions: 'Donation questions:', fullBankDetails: 'Full international bank details',
      contactEyebrow: 'Visit us', contactTitle: 'We would be glad to meet you', contactAddressLabel: 'Address', addressFull: '16-A Kyivska St, Nedoboivtsi, Chernivtsi region, Ukraine', mapTitle: 'Open directions', mapSubtitle: 'Google Maps',
      footerSub: 'Serving God and people', footerRights: 'Nedoboivtsi Baptist Church', backTop: 'Back to top'
    }
  };

  const defaultText = new Map();
  document.querySelectorAll('[data-i18n]').forEach((node) => defaultText.set(node, node.textContent));
  let language = 'uk';

  function setLanguage(next) {
    language = next;
    document.documentElement.lang = next;
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.dataset.i18n;
      node.textContent = next === 'en' ? (translations.en[key] || defaultText.get(node)) : defaultText.get(node);
    });
    const toggle = document.querySelector('[data-lang-toggle]');
    toggle.textContent = next === 'en' ? 'UA' : 'EN';
    document.title = next === 'en' ? 'Nedoboivtsi Baptist Church' : 'Церква ЄХБ села Недобоївці';
    document.querySelectorAll('[data-ukrainian-note]').forEach((node) => { node.hidden = next !== 'en'; });
  }

  const languageToggle = document.querySelector('[data-lang-toggle]');
  if (languageToggle) languageToggle.addEventListener('click', () => setLanguage(language === 'uk' ? 'en' : 'uk'));

  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.site-nav');
  if (menuButton && nav) menuButton.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  });
  if (menuButton && nav) nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
  }));

  document.querySelectorAll('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const original = language === 'en' ? 'Copy' : 'Копіювати';
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        button.textContent = language === 'en' ? 'Copied' : 'Скопійовано';
      } catch {
        button.textContent = language === 'en' ? 'Select manually' : 'Скопіюйте вручну';
      }
      window.setTimeout(() => { button.textContent = original; }, 1800);
    });
  });

  const prayerForm = document.querySelector('#prayer-form');
  if (prayerForm) prayerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const status = event.currentTarget.querySelector('.form-status');
    const submit = form.querySelector('button[type="submit"]');
    status.textContent = language === 'en' ? 'Sending…' : 'Надсилаємо…';
    submit.disabled = true;
    try {
      const response = await fetch('/api/prayer', { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Request failed');
      status.textContent = language === 'en'
        ? 'Thank you. Your request has been received.'
        : 'Дякуємо. Ваше молитовне прохання отримано.';
      form.reset();
      if (window.turnstile) window.turnstile.reset();
    } catch {
      status.textContent = language === 'en'
        ? 'Could not send the request. Please try again or email the church.'
        : 'Не вдалося надіслати. Спробуйте ще раз або напишіть на церковну пошту.';
    } finally {
      submit.disabled = false;
    }
  });

  const year = document.querySelector('#year');
  if (year && !year.textContent) year.textContent = new Date().getFullYear();
})();
