// Content registry: every editable text, button label, link and image on the public site.
// Components never hard-code copy; they call t('key'). Admin > Page content edits these.
// type: text | textarea | link | image

export const fields = [
  // Global
  { key: 'site.name', page: 'Global', label: 'Site name', type: 'text', default: 'Abraham Adegoke' },
  { key: 'nav.home', page: 'Global', label: 'Menu: Home', type: 'text', default: 'Home' },
  { key: 'nav.live', page: 'Global', label: 'Menu: Live', type: 'text', default: 'Live' },
  { key: 'nav.podcast', page: 'Global', label: 'Menu: Podcast', type: 'text', default: 'Podcast' },
  { key: 'nav.about', page: 'Global', label: 'Menu: About', type: 'text', default: 'About' },
  { key: 'nav.portfolio', page: 'Global', label: 'Menu: Portfolio', type: 'text', default: 'Ministry' },
  { key: 'nav.blog', page: 'Global', label: 'Menu: Blog', type: 'text', default: 'Blog' },
  { key: 'nav.contact', page: 'Global', label: 'Menu: Contact', type: 'text', default: 'Contact' },
  { key: 'menu.phrases', page: 'Global', label: 'Menu changing phrases (one per line)', type: 'textarea',
    default: 'Open the Word with us.\nSit with the Scripture.\nTeaching for everyday life.' },
  { key: 'footer.question', page: 'Global', label: 'Footer big question', type: 'text', default: 'Ready for your next step in the Word?' },
  { key: 'footer.btn.label', page: 'Global', label: 'Footer button label', type: 'text', default: 'Join the live teaching' },
  { key: 'footer.btn.link', page: 'Global', label: 'Footer button link', type: 'link', default: '/live' },
  { key: 'footer.note', page: 'Global', label: 'Footer small text', type: 'text', default: 'Bible teaching, live and on demand.' },
  { key: 'footer.credit', page: 'Global', label: 'Footer credit text', type: 'text', default: 'Design by Primeswitch' },
  { key: 'footer.credit.link', page: 'Global', label: 'Footer credit link (optional)', type: 'link', default: '' },

  // Home
  { key: 'home.hero.title', page: 'Home', label: 'Hero headline', type: 'text', default: 'Walking through the Word, together.' },
  { key: 'home.hero.sub', page: 'Home', label: 'Hero sub-text', type: 'textarea',
    default: 'Clear, Scripture-rooted teaching for everyday life. Join the live broadcast or listen wherever you are.' },
  { key: 'home.hero.btn1.label', page: 'Home', label: 'Hero button 1 label', type: 'text', default: 'Watch live' },
  { key: 'home.hero.btn1.link', page: 'Home', label: 'Hero button 1 link', type: 'link', default: '/live' },
  { key: 'home.hero.btn2.label', page: 'Home', label: 'Hero button 2 label', type: 'text', default: 'Listen to the podcast' },
  { key: 'home.hero.btn2.link', page: 'Home', label: 'Hero button 2 link', type: 'link', default: '/podcast' },
  { key: 'home.hero.image', page: 'Home', label: 'Hero photo (placeholder, replace in admin)', type: 'image',
    default: 'https://images.unsplash.com/photo-1504052434569-70ad5836ab65?auto=format&fit=crop&w=1600&q=80' },
  { key: 'home.live.title', page: 'Home', label: 'Live section title', type: 'text', default: 'Teach with us, live' },
  { key: 'home.live.text', page: 'Home', label: 'Live section text', type: 'textarea',
    default: 'Watch the broadcast on this page, join the chat, and catch the replay if you miss it.' },
  { key: 'home.live.btn.label', page: 'Home', label: 'Live section button label', type: 'text', default: 'Go to the live page' },
  { key: 'home.podcast.title', page: 'Home', label: 'Podcast section title', type: 'text', default: 'Latest episode' },
  { key: 'home.podcast.btn.label', page: 'Home', label: 'Podcast section button label', type: 'text', default: 'All episodes' },

  // Live
  { key: 'live.title', page: 'Live', label: 'Page title', type: 'text', default: 'Live teaching' },
  { key: 'live.intro', page: 'Live', label: 'Page intro', type: 'textarea', default: 'Watch right here. You do not need to leave this page.' },
  { key: 'live.offline.title', page: 'Live', label: 'Offline message title', type: 'text', default: 'We are not live right now' },
  { key: 'live.offline.text', page: 'Live', label: 'Offline message text', type: 'textarea', default: 'The next broadcast will appear here. Add your email below and we will tell you when it starts.' },
  { key: 'live.btn.youtube', page: 'Live', label: 'Button: watch on YouTube', type: 'text', default: 'Watch on YouTube' },
  { key: 'live.btn.facebook', page: 'Live', label: 'Button: watch on Facebook', type: 'text', default: 'Watch on Facebook' },
  { key: 'live.chat.title', page: 'Live', label: 'Chat heading', type: 'text', default: 'Live chat' },
  { key: 'live.replays.title', page: 'Live', label: 'Past teachings heading', type: 'text', default: 'Past teachings' },
  { key: 'live.replays.empty', page: 'Live', label: 'No replays message', type: 'text', default: 'Replays will appear here after each broadcast.' },
  { key: 'live.notify.title', page: 'Live', label: 'Notify heading', type: 'text', default: 'Get an email when we go live' },
  { key: 'live.notify.btn', page: 'Live', label: 'Notify button label', type: 'text', default: 'Notify me' },
  { key: 'live.notify.done', page: 'Live', label: 'Notify success message', type: 'text', default: 'Thank you. You are on the list.' },

  // Podcast
  { key: 'podcast.title', page: 'Podcast', label: 'Page title', type: 'text', default: 'The podcast' },
  { key: 'podcast.intro', page: 'Podcast', label: 'Page intro', type: 'textarea', default: 'Audio teachings you can play here or in your favourite podcast app.' },
  { key: 'podcast.empty', page: 'Podcast', label: 'No episodes message', type: 'text', default: 'The first episode is on its way.' },
  { key: 'podcast.back', page: 'Podcast', label: 'Back to all episodes link', type: 'text', default: 'Back to all episodes' },

  // Interface (small texts used across the site)
  { key: 'ui.skip', page: 'Interface', label: 'Skip to content link', type: 'text', default: 'Skip to content' },
  { key: 'ui.menu', page: 'Interface', label: 'Menu button', type: 'text', default: 'Menu' },
  { key: 'ui.close', page: 'Interface', label: 'Close button', type: 'text', default: 'Close' },
  { key: 'ui.dark', page: 'Interface', label: 'Switch to dark mode', type: 'text', default: 'Dark mode' },
  { key: 'ui.light', page: 'Interface', label: 'Switch to light mode', type: 'text', default: 'Light mode' },
  { key: 'ui.language', page: 'Interface', label: 'Language label', type: 'text', default: 'Language' },
  { key: 'ui.sending', page: 'Interface', label: 'Sending… (form button)', type: 'text', default: 'Sending…' },
  { key: 'ui.notfound.title', page: 'Interface', label: 'Page not found: title', type: 'text', default: 'Page not found' },
  { key: 'ui.notfound.text', page: 'Interface', label: 'Page not found: text', type: 'text', default: 'That page does not exist.' },
  { key: 'ui.notfound.link', page: 'Interface', label: 'Page not found: link', type: 'text', default: 'Go to the home page' },
  { key: 'ui.mini.live', page: 'Interface', label: 'Mini player: live label', type: 'text', default: 'Live now' },
  { key: 'ui.mini.play', page: 'Interface', label: 'Mini player: play here', type: 'text', default: 'Watch here' },
  { key: 'ui.mini.open', page: 'Interface', label: 'Mini player: open live page', type: 'text', default: 'Open the live page' },
  { key: 'ui.mini.close', page: 'Interface', label: 'Mini player: close', type: 'text', default: 'Close' },
  { key: 'nav.series', page: 'Global', label: 'Menu: Series', type: 'text', default: 'Series' },
  { key: 'nav.give', page: 'Global', label: 'Menu: Give', type: 'text', default: 'Give' },
  { key: 'nav.book', page: 'Global', label: 'Menu: Invite', type: 'text', default: 'Invite Abraham' },

  // Home extras
  { key: 'home.series.title', page: 'Home', label: 'Series section title', type: 'text', default: 'Teaching series' },
  { key: 'home.series.btn', page: 'Home', label: 'Series section button', type: 'text', default: 'All series' },
  { key: 'home.posts.title', page: 'Home', label: 'Latest articles title', type: 'text', default: 'Latest articles' },
  { key: 'home.posts.btn', page: 'Home', label: 'Latest articles button', type: 'text', default: 'All articles' },
  { key: 'home.booking.title', page: 'Home', label: 'Invitation section title', type: 'text', default: 'Invite Abraham to teach' },
  { key: 'home.booking.text', page: 'Home', label: 'Invitation section text', type: 'textarea', default: 'Churches, conferences, schools and online events. Tell us about yours.' },
  { key: 'home.booking.btn', page: 'Home', label: 'Invitation section button', type: 'text', default: 'Send an invitation' },
  { key: 'testimonials.title', page: 'Home', label: 'Testimonials strip title', type: 'text', default: 'What people are saying' },

  // Series
  { key: 'series.title', page: 'Series', label: 'Page title', type: 'text', default: 'Teaching series' },
  { key: 'series.intro', page: 'Series', label: 'Page intro', type: 'textarea', default: 'Follow a topic from start to finish across articles, audio and video.' },
  { key: 'series.empty', page: 'Series', label: 'No series message', type: 'text', default: 'The first series is on its way.' },
  { key: 'series.back', page: 'Series', label: 'Back link', type: 'text', default: 'Back to all series' },
  { key: 'series.count', page: 'Series', label: 'Count label (after the number)', type: 'text', default: 'teachings' },
  { key: 'series.items', page: 'Series', label: 'Items heading', type: 'text', default: 'In this series' },
  { key: 'series.read', page: 'Series', label: 'Read article link', type: 'text', default: 'Read the article' },

  // Giving
  { key: 'give.title', page: 'Give', label: 'Title', type: 'text', default: 'Give' },
  { key: 'give.text', page: 'Give', label: 'Text', type: 'textarea', default: 'Your giving helps this teaching reach more people. Thank you.' },
  { key: 'give.btn.label', page: 'Give', label: 'Online giving button label', type: 'text', default: 'Give online' },
  { key: 'give.bank.title', page: 'Give', label: 'Bank transfer heading', type: 'text', default: 'Bank transfer' },
  { key: 'give.off', page: 'Give', label: 'Message when giving is switched off', type: 'text', default: 'Giving is not available right now.' },

  // Booking
  { key: 'book.title', page: 'Book', label: 'Page title', type: 'text', default: 'Invite Abraham' },
  { key: 'book.intro', page: 'Book', label: 'Page intro', type: 'textarea', default: 'Tell us about your event and we will get back to you.' },
  { key: 'book.name', page: 'Book', label: 'Name label', type: 'text', default: 'Your name' },
  { key: 'book.email', page: 'Book', label: 'Email label', type: 'text', default: 'Your email' },
  { key: 'book.phone', page: 'Book', label: 'Phone label', type: 'text', default: 'Phone (optional)' },
  { key: 'book.org', page: 'Book', label: 'Church or organisation label', type: 'text', default: 'Church or organisation' },
  { key: 'book.type', page: 'Book', label: 'Event type label', type: 'text', default: 'Type of event' },
  { key: 'book.type.options', page: 'Book', label: 'Event types (one per line)', type: 'textarea', default: 'Church service\nConference\nSeminar or workshop\nSchool or college\nOnline event\nOther' },
  { key: 'book.date', page: 'Book', label: 'Date label', type: 'text', default: 'Date or dates' },
  { key: 'book.location', page: 'Book', label: 'Location label', type: 'text', default: 'Location (city, or online)' },
  { key: 'book.audience', page: 'Book', label: 'Audience size label', type: 'text', default: 'Expected audience size' },
  { key: 'book.message', page: 'Book', label: 'Message label', type: 'text', default: 'Tell us more' },
  { key: 'book.btn.send', page: 'Book', label: 'Send button label', type: 'text', default: 'Send invitation' },
  { key: 'book.done', page: 'Book', label: 'Success message', type: 'text', default: 'Thank you. We have received your invitation and will reply soon.' },

  // About
  { key: 'about.title', page: 'About', label: 'Page title', type: 'text', default: 'About Abraham' },
  { key: 'about.lead', page: 'About', label: 'Intro line', type: 'textarea', default: 'A Bible teacher helping people understand Scripture and live it out.' },
  { key: 'about.body', page: 'About', label: 'Story (blank line between paragraphs)', type: 'textarea',
    default: 'Write Abraham\'s story here: how he came to teach, what he believes, and who his teaching is for.\n\nEdit this text in Admin, Page content, About.' },
  { key: 'about.image', page: 'About', label: 'Portrait photo', type: 'image', default: '' },
  { key: 'about.btn.label', page: 'About', label: 'Button label', type: 'text', default: 'Get in touch' },
  { key: 'about.btn.link', page: 'About', label: 'Button link', type: 'link', default: '/contact' },

  // Portfolio (ministry work)
  { key: 'portfolio.title', page: 'Portfolio', label: 'Page title', type: 'text', default: 'Ministry and teaching' },
  { key: 'portfolio.intro', page: 'Portfolio', label: 'Page intro', type: 'textarea', default: 'Series, conferences, teaching projects and case studies.' },
  { key: 'portfolio.all', page: 'Portfolio', label: 'Filter: all', type: 'text', default: 'All' },
  { key: 'portfolio.empty', page: 'Portfolio', label: 'No projects message', type: 'text', default: 'Projects will appear here soon.' },
  { key: 'portfolio.back', page: 'Portfolio', label: 'Back link', type: 'text', default: 'Back to all work' },
  { key: 'portfolio.gallery', page: 'Portfolio', label: 'Gallery heading', type: 'text', default: 'Gallery' },

  // Blog
  { key: 'blog.title', page: 'Blog', label: 'Page title', type: 'text', default: 'Blog' },
  { key: 'blog.intro', page: 'Blog', label: 'Page intro', type: 'textarea', default: 'Articles, reflections and study notes.' },
  { key: 'blog.empty', page: 'Blog', label: 'No articles message', type: 'text', default: 'The first article is on its way.' },
  { key: 'blog.back', page: 'Blog', label: 'Back link', type: 'text', default: 'Back to all articles' },
  { key: 'blog.read', page: 'Blog', label: 'Read more label', type: 'text', default: 'Read article' },

  // Contact
  { key: 'contact.title', page: 'Contact', label: 'Page title', type: 'text', default: 'Contact' },
  { key: 'contact.intro', page: 'Contact', label: 'Page intro', type: 'textarea', default: 'Questions, prayer requests or invitations to teach. Send a message and we will reply.' },
  { key: 'contact.name', page: 'Contact', label: 'Name field label', type: 'text', default: 'Your name' },
  { key: 'contact.email', page: 'Contact', label: 'Email field label', type: 'text', default: 'Your email' },
  { key: 'contact.message', page: 'Contact', label: 'Message field label', type: 'text', default: 'Your message' },
  { key: 'contact.btn.send', page: 'Contact', label: 'Send button label', type: 'text', default: 'Send message' },
  { key: 'contact.done', page: 'Contact', label: 'Success message', type: 'text', default: 'Thank you. Your message has been sent.' },
  { key: 'contact.direct', page: 'Contact', label: 'Public contact email (optional, shown on the page)', type: 'text', default: '' },
]

export const defaults = Object.fromEntries(fields.map((f) => [f.key, f.default]))

export const defaultLive = {
  mode: 'channel', // 'channel' | 'video'
  channelId: '',
  videoUrl: '',
  chatVideoId: '',
  status: 'offline', // 'live' | 'soon' | 'offline' | 'replay'
  chat: true,
  nextStreamAt: '',
  nextTitle: '',
  youtubeUrl: '',
  facebookUrl: '',
  autoStatus: false, // true = the Worker reads YouTube every few minutes and sets status, replays and chat itself
  replayHours: 72, // how long after a broadcast ends the page keeps showing the replay
}
