// Central test data / environment config. Reusable for regression.
module.exports = {
  brand: 'Carasun',
  baseURL: 'https://uat-spiderman-web-carasun.sociolabs.io',
  ssoLoginURL:
    'https://spiderman-soco-central-login.sociolabs.io/?callback_url=https%3A%2F%2Fuat-spiderman-web-carasun.sociolabs.io%2F',
  apiHost: 'spiderman-ms-spiderman.sociolabs.io',

  // Credentials come from environment (see .env.example). Never hardcode a real password here.
  credentials: {
    valid: {
      username: process.env.CARASUN_USERNAME || 'test.user@mailinator.com',
      password: process.env.CARASUN_PASSWORD || 'CHANGE_ME',
    },
    invalid: {
      username: process.env.CARASUN_USERNAME || 'test.user@mailinator.com',
      password: 'WrongPass!1',
    },
    otp: process.env.CARASUN_OTP || '000000',
    verificationMethod: /Lewat WhatsApp/i,
  },

  // Malicious-input sanity strings (we assert the app doesn't break/execute them)
  injection: {
    sqli: "' OR 1=1--",
    xss: '<script>alert(1)</script>',
    long: 'a'.repeat(600),
  },

  routes: {
    home: '/',
    plp: '/products',
    cart: '/shopping-bag',
    checkout: '/checkout',
    orders: '/orders',
    wishlist: '/wishlist',
    savedAddress: '/saved-address',
    about: '/about-us',
    community: '/community',
    findUs: '/find-us',
    contactUs: '/contact-us',
    faq: '/faq',
    privacy: '/privacy-policy',
    terms: '/terms-conditions',
  },

  paymentMethod: /virtual account|bank transfer|va\b/i,
};
