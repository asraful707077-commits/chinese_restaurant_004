// server.ts
import "dotenv/config";
import express from "express";
import fs3 from "node:fs";
import os2 from "node:os";
import path3 from "node:path";
import crypto4 from "node:crypto";
import { z as z2 } from "zod";

// server/auth.ts
import crypto from "node:crypto";

// server/defaults.ts
var ALL_PERMISSIONS = [
  "dashboard.view",
  "analytics.view",
  "reports.export",
  "audit.view",
  "orders.view",
  "orders.manage",
  "kitchen.manage",
  "delivery.manage",
  "tables.manage",
  "reservations.manage",
  "menu.view",
  "menu.manage",
  "inventory.manage",
  "customers.view",
  "customers.manage",
  "reviews.manage",
  "marketing.manage",
  "cms.view",
  "cms.edit",
  "cms.publish",
  "design.manage",
  "finance.view",
  "finance.manage",
  "settings.manage",
  "users.manage",
  "system.backup"
];
var ROLE_DEFAULT_PERMISSIONS = {
  super_admin: [...ALL_PERMISSIONS],
  restaurant_manager: [
    "dashboard.view",
    "analytics.view",
    "reports.export",
    "audit.view",
    "orders.view",
    "orders.manage",
    "kitchen.manage",
    "delivery.manage",
    "tables.manage",
    "reservations.manage",
    "menu.view",
    "menu.manage",
    "inventory.manage",
    "customers.view",
    "customers.manage",
    "reviews.manage",
    "marketing.manage",
    "cms.view",
    "finance.view"
  ],
  order_manager: [
    "dashboard.view",
    "orders.view",
    "orders.manage",
    "delivery.manage",
    "tables.manage",
    "reservations.manage",
    "customers.view",
    "menu.view"
  ],
  kitchen_staff: ["dashboard.view", "orders.view", "kitchen.manage", "menu.view", "inventory.manage"],
  marketing_manager: [
    "dashboard.view",
    "analytics.view",
    "reports.export",
    "customers.view",
    "reviews.manage",
    "marketing.manage",
    "cms.view",
    "cms.edit",
    "cms.publish"
  ],
  content_editor: [
    "dashboard.view",
    "menu.view",
    "reviews.manage",
    "cms.view",
    "cms.edit",
    "cms.publish",
    "design.manage"
  ],
  financial_manager: [
    "dashboard.view",
    "analytics.view",
    "reports.export",
    "audit.view",
    "orders.view",
    "finance.view",
    "finance.manage"
  ]
};
var DEFAULT_DASHBOARD_WIDGETS = [
  { id: "w-rev", title: "Revenue Overview", type: "revenue_overview", visible: true, order: 0, size: "sm" },
  { id: "w-today", title: "Today's Orders", type: "today_orders", visible: true, order: 1, size: "sm" },
  { id: "w-pending", title: "Pending Orders", type: "pending_orders", visible: true, order: 2, size: "sm" },
  { id: "w-res", title: "Active Reservations", type: "active_reservations", visible: true, order: 3, size: "sm" },
  { id: "w-sales", title: "Revenue Trend", type: "sales_chart", visible: true, order: 4, size: "lg" },
  { id: "w-status", title: "Order Status Distribution", type: "order_status", visible: true, order: 5, size: "md" },
  { id: "w-dishes", title: "Popular Dishes", type: "popular_dishes", visible: true, order: 6, size: "md" },
  { id: "w-tx", title: "Recent Transactions", type: "recent_transactions", visible: true, order: 7, size: "lg" },
  { id: "w-stock", title: "Low-Stock Alerts", type: "low_stock", visible: true, order: 8, size: "md" },
  { id: "w-reviews", title: "Recent Reviews", type: "recent_reviews", visible: true, order: 9, size: "md" },
  { id: "w-cust", title: "Customer Activity", type: "customer_activity", visible: false, order: 10, size: "md" },
  { id: "w-perf", title: "Business Performance", type: "business_performance", visible: false, order: 11, size: "lg" }
];
function createDefaultCmsConfig() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return {
    homepageSections: [
      {
        id: "sec-hero",
        type: "hero",
        label: "Hero Showcase",
        eyebrow: "Morning Courtyard \xB7 08:00 \u2013 11:30",
        title: "Steam, Porcelain, and Quiet First Light",
        subtitle: "Eighteen-fold crab roe xiaolongbao, hand-rolled crystal har gow, and mountain oolongs steeped over sunlit celadon.",
        ctaLabel: "Reserve a Table",
        ctaTarget: "reserve",
        secondaryCtaLabel: "Explore Menu",
        secondaryCtaTarget: "menu",
        image: "/src/assets/images/hero_dining_room_1797610729316.jpg",
        layout: "editorial",
        bgStyle: "default",
        visible: true,
        order: 0
      },
      {
        id: "sec-signatures",
        type: "signature_collection",
        label: "Signature Collection",
        eyebrow: "01. Signature Collection",
        title: "Iconic Plates of the Courtyard",
        subtitle: "Refined Cantonese & Huaiyang classics crafted from heirloom ingredients and orchard-wood fire.",
        ctaLabel: "Full Menu",
        ctaTarget: "menu",
        layout: "editorial",
        bgStyle: "default",
        visible: true,
        order: 1
      },
      {
        id: "sec-story",
        type: "restaurant_story",
        label: "Six Pillars of Craft",
        eyebrow: "02. Six Pillars of Craft",
        title: "A Radial Study in Heat, Time, and Tea",
        subtitle: "Select any craft node around the courtyard ring to inspect how each course is built from first broth to final tea pour.",
        layout: "centered",
        bgStyle: "surface-alt",
        visible: true,
        order: 2
      },
      {
        id: "sec-categories",
        type: "food_categories",
        label: "Circular Category Explorer",
        eyebrow: "03. Explore by Chapter",
        title: "Twelve Culinary Chapters",
        subtitle: "Move around our circular chapter showcase\u2014from morning bamboo baskets to single-estate mountain tea.",
        layout: "default",
        bgStyle: "default",
        visible: true,
        order: 3
      },
      {
        id: "sec-promo",
        type: "promo_banner",
        label: "Seasonal Offers",
        eyebrow: "04. Seasonal Privileges",
        title: "House Offers & Welcome Gifts",
        subtitle: "Complimentary Phoenix Oolong pairing on evening reservations, or exclusive pickup privileges.",
        ctaLabel: "Order Menu",
        ctaTarget: "menu",
        layout: "split",
        bgStyle: "surface-alt",
        visible: true,
        order: 4
      },
      {
        id: "sec-featured",
        type: "featured_dishes",
        label: "Dining Experiences",
        eyebrow: "05. Dining Modes",
        title: "Curated Hospitality Across Every Occasion",
        subtitle: "All-day courtyard dining, secluded Jade Salon banquets, tasting counters, and vented stoneware-grade delivery.",
        layout: "default",
        bgStyle: "default",
        visible: true,
        order: 5
      },
      {
        id: "sec-chef",
        type: "chef_intro",
        label: "Chef Introduction",
        eyebrow: "Executive Chef & Founder",
        title: "Liang Wei \xB7 \u6881\u4F1F",
        subtitle: "Trained across Guangzhou dim sum halls and Suzhou banquet kitchens, Chef Liang champions quiet precision: long-simmered broths, minimal seasoning, and live orchard-wood fire.",
        ctaLabel: "Read Full Story",
        ctaTarget: "story",
        secondaryCtaLabel: "Meet Us at the Table",
        secondaryCtaTarget: "reserve",
        image: "/src/assets/images/chef_portrait_1797610731605.jpg",
        layout: "split",
        bgStyle: "surface-alt",
        visible: true,
        order: 6
      },
      {
        id: "sec-gallery",
        type: "gallery",
        label: "Culinary Gallery",
        eyebrow: "06. Culinary Gallery",
        title: "Moments from the Table & Hearth",
        subtitle: "A curated visual journal of bamboo steamers, applewood roasting, and celadon table settings.",
        layout: "default",
        bgStyle: "default",
        visible: true,
        order: 7
      },
      {
        id: "sec-testimonials",
        type: "testimonials",
        label: "Guest Reflections",
        eyebrow: "07. Verified Guests",
        title: "Reflections from the Courtyard",
        subtitle: "Impressions shared by diners across morning dim sum, afternoon wok service, and twilight tastings.",
        layout: "default",
        bgStyle: "surface-alt",
        visible: true,
        order: 8
      },
      {
        id: "sec-reservations",
        type: "reservations",
        label: "Reservation Callout",
        eyebrow: "08. Evening & Courtyard Seating",
        title: "Reserve Your Table in the Courtyard",
        subtitle: "Select between sunlit bamboo windows, the chef\u2019s hearth counter, the Oolong Pavilion, or the private Jade Salon.",
        ctaLabel: "Reserve a Table",
        ctaTarget: "reserve",
        layout: "centered",
        bgStyle: "accent-tint",
        visible: true,
        order: 9
      },
      {
        id: "sec-newsletter",
        type: "newsletter",
        label: "Seasonal Journal Newsletter",
        eyebrow: "Seasonal Dispatches",
        title: "Receive First Invitations to Tasting Menus",
        subtitle: "Occasional notes from Chef Liang on new harvest teas, whole-duck seatings, and seasonal chapters.",
        ctaLabel: "Subscribe",
        ctaTarget: "newsletter",
        layout: "centered",
        bgStyle: "surface",
        visible: false,
        order: 10
      },
      {
        id: "sec-contact",
        type: "contact_info",
        label: "Contact Information",
        eyebrow: "Visit the House",
        title: "418 Mercer Courtyard, West SoHo",
        subtitle: "Open daily from morning dim sum through late evening salon service.",
        ctaLabel: "Contact Concierge",
        ctaTarget: "story",
        layout: "split",
        bgStyle: "default",
        visible: false,
        order: 11
      }
    ],
    pages: [
      {
        id: "pg-home",
        slug: "home",
        title: "Home",
        metaTitle: "Q\u012Bngl\xEDn House \u2014 Contemporary Cantonese & Huaiyang Dining",
        metaDescription: "An editorial Chinese dining house in West SoHo shifting atmosphere from morning dim sum to twilight Peking duck.",
        heroTitle: "Steam, Porcelain, and Quiet First Light",
        heroSubtitle: "Contemporary Cantonese & Huaiyang dining house.",
        heroImage: "/src/assets/images/hero_dining_room_1797610729316.jpg",
        body: "Managed dynamically via the Homepage Builder.",
        layout: "editorial",
        visible: true,
        published: true,
        updatedAt: now
      },
      {
        id: "pg-about",
        slug: "about",
        title: "About & Story",
        metaTitle: "Our Story & Chef Liang Wei \u2014 Q\u012Bngl\xEDn House",
        metaDescription: "Discover our architectural courtyard, culinary philosophy, and Executive Chef Liang Wei.",
        heroTitle: "Architecture, Patience, and Wok Fire",
        heroSubtitle: "Named for the quiet bamboo grove surrounding a celadon tea pavilion.",
        heroImage: "/src/assets/images/hero_dining_room_1797610729316.jpg",
        body: "Q\u012Bngl\xEDn House balances the delicate broth traditions of Huaiyang cuisine with the high-heat theatrical precision of Cantonese roasting and dim sum.\n\nEvery shift\u2014from morning dim sum steamers to late-night Wagyu mapo and Phoenix oolong\u2014has its own temperature, lighting curve, and service tempo.",
        layout: "split",
        visible: true,
        published: true,
        updatedAt: now
      },
      {
        id: "pg-menu",
        slug: "menu",
        title: "Dining Menu",
        metaTitle: "Seasonal Menu \u2014 Q\u012Bngl\xEDn House",
        metaDescription: "Explore twelve culinary chapters including dim sum, Peking duck, lobster yi mein, and single-estate teas.",
        heroTitle: "Twelve Culinary Chapters",
        heroSubtitle: "Crafted daily with heirloom grains, fermented condiments, and orchard-wood smoke.",
        body: "",
        layout: "editorial",
        visible: true,
        published: true,
        updatedAt: now
      },
      {
        id: "pg-dish-details",
        slug: "dish-details",
        title: "Food Details",
        metaTitle: "Dish Details \u2014 Q\u012Bngl\xEDn House",
        metaDescription: "Detailed ingredients, dietary markers, flavor profiles, and customizations for every dish.",
        heroTitle: "Craft & Provenance",
        heroSubtitle: "Ingredients, spice balance, and preparation notes.",
        body: "",
        layout: "centered",
        visible: true,
        published: true,
        updatedAt: now
      },
      {
        id: "pg-gallery",
        slug: "gallery",
        title: "Gallery",
        metaTitle: "Gallery \u2014 Q\u012Bngl\xEDn House",
        metaDescription: "Visual moments from the courtyard pavilion, hearth kitchen, and celadon table.",
        heroTitle: "Moments from the Table & Hearth",
        heroSubtitle: "A visual archive of Q\u012Bngl\xEDn House.",
        body: "",
        layout: "editorial",
        visible: true,
        published: true,
        updatedAt: now
      },
      {
        id: "pg-reservations",
        slug: "reservations",
        title: "Reservations",
        metaTitle: "Reserve a Table \u2014 Q\u012Bngl\xEDn House",
        metaDescription: "Book courtyard seating, the chef counter, tea room alcove, or the private Jade Salon.",
        heroTitle: "Reserve Your Table",
        heroSubtitle: "Choose your seating zone and arrival time.",
        body: "",
        layout: "split",
        visible: true,
        published: true,
        updatedAt: now
      },
      {
        id: "pg-offers",
        slug: "special-offers",
        title: "Special Offers",
        metaTitle: "Seasonal Privileges \u2014 Q\u012Bngl\xEDn House",
        metaDescription: "Current seasonal offers, welcome delivery privileges, and tea pairing invitations.",
        heroTitle: "House Offers & Welcome Gifts",
        heroSubtitle: "Active promotional codes and evening privileges.",
        body: "",
        layout: "centered",
        visible: true,
        published: true,
        updatedAt: now
      },
      {
        id: "pg-contact",
        slug: "contact",
        title: "Contact",
        metaTitle: "Contact & Private Dining \u2014 Q\u012Bngl\xEDn House",
        metaDescription: "Inquire about private dining in the Jade Salon, press visits, or dietary planning.",
        heroTitle: "Contact the House",
        heroSubtitle: "418 Mercer Courtyard, West SoHo, New York.",
        body: "",
        layout: "split",
        visible: true,
        published: true,
        updatedAt: now
      },
      {
        id: "pg-faq",
        slug: "faq",
        title: "FAQ",
        metaTitle: "Frequently Asked Questions \u2014 Q\u012Bngl\xEDn House",
        metaDescription: "Answers regarding private dining, Peking duck pre-orders, dietary options, and delivery.",
        heroTitle: "Frequently Asked Questions",
        heroSubtitle: "Helpful details before your visit or delivery.",
        body: "",
        layout: "centered",
        visible: true,
        published: true,
        updatedAt: now
      }
    ],
    navigation: {
      logoText: "Q\u012Bngl\xEDn House",
      logoChinese: "\u9752\u6797\u8F69",
      tagline: "Contemporary Cantonese & Huaiyang Dining",
      sticky: true,
      hideOnScroll: true,
      showSearch: true,
      showThemeSelector: true,
      showAccount: true,
      showMobileBottomNav: true,
      ctaLabel: "Reserve",
      ctaTarget: "reserve",
      appearance: "floating-capsule",
      items: [
        { id: "nav-home", label: "Home", route: "home", visible: true, order: 0 },
        { id: "nav-story", label: "Story", route: "story", visible: true, order: 1 },
        { id: "nav-menu", label: "Menu", route: "menu", visible: true, order: 2, hasMegaMenu: true },
        { id: "nav-signatures", label: "Signatures", route: "home", section: "signatures", visible: true, order: 3 },
        { id: "nav-offers", label: "Offers", route: "home", section: "offers", visible: true, order: 4 },
        { id: "nav-gallery", label: "Gallery", route: "home", section: "gallery", visible: true, order: 5 },
        { id: "nav-contact", label: "Contact", route: "story", section: "contact", visible: true, order: 6 }
      ]
    },
    footer: {
      description: "Contemporary Cantonese & Huaiyang dining guided by daylight, wood fire, and mountain oolong.",
      columns: [
        {
          id: "fc-explore",
          heading: "Explore",
          links: [
            { label: "Dining Menu", route: "menu" },
            { label: "Special Offers", route: "home", section: "offers" },
            { label: "Table Reservations", route: "reserve" },
            { label: "Our Story & Chef", route: "story" },
            { label: "Member Account", route: "account" },
            { label: "Management Portal", route: "admin" }
          ]
        }
      ],
      socialLinks: [
        { platform: "Instagram", url: "https://instagram.com", handle: "@qinglinhouse" },
        { platform: "Xiaohongshu", url: "https://xiaohongshu.com", handle: "\u9752\u6797\u8F69 Q\u012Bngl\xEDn" }
      ],
      newsletterEnabled: true,
      newsletterHeading: "Seasonal Journal",
      copyrightText: "\xA9 2026 Q\u012Bngl\xEDn House. All rights reserved.",
      paymentMethods: ["Visa", "Mastercard", "Amex", "Apple Pay"],
      showThemeControl: true
    },
    popup: {
      id: "popup-autumn",
      enabled: false,
      title: "Autumn Harvest Tasting Invitation",
      body: "Enjoy 15% off your first online order over $60 with code AUTUMN15, or reserve our evening Phoenix Oolong pairing.",
      couponCode: "AUTUMN15",
      ctaLabel: "Explore Seasonal Menu",
      ctaTarget: "menu",
      image: "/src/assets/images/dish_peking_duck_1797610730190.jpg",
      trigger: "delay",
      delaySeconds: 6
    },
    seo: {
      siteTitle: "Q\u012Bngl\xEDn House \u2014 Contemporary Cantonese & Huaiyang Dining House",
      siteDescription: "An award-winning contemporary Chinese dining house featuring dynamic time-based ambiance, 12 curated culinary chapters, live table reservations, and online ordering.",
      keywords: "Chinese fine dining, Cantonese, Huaiyang, Peking duck, dim sum, SoHo restaurant, tea pairing",
      ogImage: "/src/assets/images/hero_dining_room_1797610729316.jpg",
      canonicalUrl: "https://qinglinhouse.com",
      allowIndexing: true
    },
    gallery: [
      { id: "gal-1", src: "/src/assets/images/hero_dining_room_1797610729316.jpg", caption: "Bamboo Courtyard Pavilion", detail: "Daylight dining beside sculpted celadon", shape: "organic-1", visible: true },
      { id: "gal-2", src: "/src/assets/images/dish_peking_duck_1797610730190.jpg", caption: "Applewood Carving Service", detail: "Whole & half duck roasted nightly", shape: "circle", visible: true },
      { id: "gal-3", src: "/src/assets/images/dish_xiaolongbao_1797610730283.jpg", caption: "Morning Steamer Craft", detail: "Bamboo baskets folded to order", shape: "organic-1", visible: true },
      { id: "gal-4", src: "/src/assets/images/dish_lobster_noodles_1797610730336.jpg", caption: "Wok-Seared Yi Mein", detail: "High-heat scallion oil emulsion", shape: "organic-2", visible: true },
      { id: "gal-5", src: "/src/assets/images/dish_wagyu_mapo_1797610731232.jpg", caption: "Evening Stoneware Table", detail: "A5 Wagyu folded into silken tofu", shape: "circle", visible: true },
      { id: "gal-6", src: "/src/assets/images/chef_portrait_1797610731605.jpg", caption: "Open Hearth Kitchen", detail: "Led by Executive Chef Liang Wei", shape: "asym", visible: true }
    ],
    testimonials: [
      {
        id: "tst-1",
        name: "Eleanor Lin",
        initials: "EL",
        role: "Culinary Editor, Metropolitan Review",
        rating: 5,
        date: "Nov 2026",
        orderedDish: "Crab Roe Xiaolongbao & Phoenix Oolong",
        quote: "Q\u012Bngl\xEDn House treats wok heat and fermentation with the patience of a gallery. Every course arrives with remarkable clarity and warmth.",
        verified: true,
        featured: true
      },
      {
        id: "tst-2",
        name: "David Halvorsen",
        initials: "DH",
        role: "Partner, Mercer Architecture Studio",
        rating: 5,
        date: "Dec 2026",
        orderedDish: "Orchard-Wood Peking Duck",
        quote: "We booked the courtyard for dim sum in morning light and returned at dusk for the Peking duck\u2014both felt unmistakably cohesive yet distinct.",
        verified: true,
        featured: true
      },
      {
        id: "tst-3",
        name: "Mei-Hua Tang",
        initials: "MT",
        role: "Collector & Regular Guest, SoHo",
        rating: 5,
        date: "Dec 2026",
        orderedDish: "Seared Wagyu Mapo Tofu",
        quote: "The Wagyu mapo balances fragrant green peppercorn without dulling the sweetness of the house tofu. Serene from first tea pour to dessert.",
        verified: true,
        featured: true
      }
    ],
    faqs: [
      {
        id: "faq-1",
        question: "Do I need to pre-order the Whole Orchard-Wood Peking Duck?",
        answer: "Half ducks are carved throughout evening service. Whole ducks air-dry for 48 hours and are best requested when booking your table or at least 24 hours ahead.",
        category: "Reservations",
        visible: true
      },
      {
        id: "faq-2",
        question: "Can you accommodate vegetarian, vegan, or gluten-free guests?",
        answer: "Yes. Dedicated woks and gluten-free tamari are available upon request. Use our menu dietary filters or note restrictions on your reservation.",
        category: "Dietary",
        visible: true
      },
      {
        id: "faq-3",
        question: "How does private dining in The Jade Salon work?",
        answer: "Our secluded Private Suite accommodates up to 10 guests with curated tasting menus, whole Peking duck service, and dedicated oolong tea sommeliers.",
        category: "Private Dining",
        visible: true
      },
      {
        id: "faq-4",
        question: "Why does the website theme shift throughout the day?",
        answer: "Our dining room moves across four moods\u2014celadon morning light, warm travertine lunch, amber twilight, and midnight jade supper. The interface mirrors local time automatically, or you can switch manually anytime.",
        category: "Experience",
        visible: true
      }
    ],
    design: {
      globalAccentOverride: null,
      manualThemeOverride: null,
      autoThemeScheduling: true,
      themes: {
        morning: {
          bg: "#f4f6f3",
          surface: "#ffffff",
          surfaceAlt: "#e8ede6",
          text: "#14201c",
          textMuted: "#50635c",
          border: "rgba(20, 32, 28, 0.12)",
          primary: "#1e433b",
          secondary: "#5c7a6f",
          accent: "#214d43",
          accentHover: "#16362f",
          accentInk: "#f7faf8",
          highlight: "#a96f54",
          glass: "rgba(244, 246, 243, 0.8)",
          heroOverlayOpacity: 0.72,
          shadowStrength: "soft",
          isDark: false,
          heroEyebrow: "Morning Courtyard \xB7 08:00 \u2013 11:30",
          heroHeadline: "Steam, Porcelain, and Quiet First Light",
          heroSubline: "Eighteen-fold crab roe xiaolongbao, hand-rolled crystal har gow, and mountain oolongs steeped over sunlit celadon.",
          atmosphereNote: "Fresh celadon dawn palette matched to morning light.",
          scheduleStartHour: 5,
          scheduleEndHour: 11
        },
        afternoon: {
          bg: "#f5f1ea",
          surface: "#ffffff",
          surfaceAlt: "#ebe3d7",
          text: "#1f1a15",
          textMuted: "#615548",
          border: "rgba(31, 26, 21, 0.12)",
          primary: "#2e4034",
          secondary: "#756450",
          accent: "#a64a2e",
          accentHover: "#893b23",
          accentInk: "#fdf9f5",
          highlight: "#526854",
          glass: "rgba(245, 241, 234, 0.82)",
          heroOverlayOpacity: 0.76,
          shadowStrength: "soft",
          isDark: false,
          heroEyebrow: "Afternoon Table \xB7 12:00 \u2013 16:30",
          heroHeadline: "Roaring Wok Heat in Sun-Washed Stone",
          heroSubline: "Vibrant seasonal greens, blistered lobster yi mein, and chilled botanicals built for unhurried midday conversation.",
          atmosphereNote: "Warm travertine and persimmon palette matched to midday.",
          scheduleStartHour: 12,
          scheduleEndHour: 16
        },
        evening: {
          bg: "#1c1419",
          surface: "#271c23",
          surfaceAlt: "#32242d",
          text: "#f3ebe5",
          textMuted: "#bba8b0",
          border: "rgba(243, 235, 229, 0.14)",
          primary: "#e7d1ba",
          secondary: "#b98a7c",
          accent: "#c98956",
          accentHover: "#dc9d69",
          accentInk: "#1a1216",
          highlight: "#c79a74",
          glass: "rgba(28, 20, 25, 0.78)",
          heroOverlayOpacity: 0.84,
          shadowStrength: "medium",
          isDark: true,
          heroEyebrow: "Evening Service \xB7 17:00 \u2013 19:59",
          heroHeadline: "Amber Glaze, Wood Smoke, and Dusk",
          heroSubline: "Applewood-roasted Peking duck carved tableside alongside aged Shaoxing wine and soft copper lantern light.",
          atmosphereNote: "Plum obsidian and amber copper palette matched to sunset.",
          scheduleStartHour: 17,
          scheduleEndHour: 19
        },
        night: {
          bg: "#0b1211",
          surface: "#131e1c",
          surfaceAlt: "#1b2a27",
          text: "#eeebe5",
          textMuted: "#93a39e",
          border: "rgba(238, 235, 229, 0.12)",
          primary: "#d6b57c",
          secondary: "#6c8f85",
          accent: "#caa463",
          accentHover: "#dec084",
          accentInk: "#0b1211",
          highlight: "#80a69a",
          glass: "rgba(11, 18, 17, 0.8)",
          heroOverlayOpacity: 0.88,
          shadowStrength: "deep",
          isDark: true,
          heroEyebrow: "Night Dining \xB7 20:00 \u2013 Late",
          heroHeadline: "Intimate Fire Under Midnight Jade",
          heroSubline: "Seared Wagyu mapo tofu, binchotan short rib, and rare single-estate tea poured beneath quiet brass light.",
          atmosphereNote: "Deep emerald-obsidian and brass palette matched to night.",
          scheduleStartHour: 20,
          scheduleEndHour: 4
        }
      },
      components: {
        cardVariant: "signature",
        buttonShape: "capsule",
        cardRadiusPx: 34,
        circleImageScale: "balanced",
        showConcentricRings: true,
        showTextHalo: true,
        hoverAnimation: "lift",
        sectionSpacing: "balanced",
        imageProportion: "square",
        displayFont: "Cormorant Garamond",
        bodyFont: "Plus Jakarta Sans",
        baseFontScale: 1,
        animationsEnabled: true
      }
    },
    dashboardLayout: DEFAULT_DASHBOARD_WIDGETS,
    updatedAt: now,
    updatedBy: "System Bootstrap"
  };
}
function createDefaultSystemConfig() {
  return {
    paymentMethods: {
      card: true,
      applePay: true,
      cashOnPickup: true
    },
    delivery: {
      enabled: true,
      pickupEnabled: true,
      avgPrepMins: 22,
      avgDeliveryMins: 32,
      maxRadiusKm: 8,
      zones: ["SoHo", "Tribeca", "Greenwich Village", "NoLita", "Lower East Side"]
    },
    notifications: {
      newOrders: true,
      cancelledOrders: true,
      reservations: true,
      lowInventory: true,
      reviews: true,
      refunds: true,
      emailDigest: false
    },
    loyalty: {
      enabled: true,
      pointsPerDollar: 5,
      silverThreshold: 500,
      goldThreshold: 1500,
      platinumThreshold: 3500,
      rewardValuePer100Pts: 5
    },
    security: {
      sessionTtlHours: 168,
      requireStrongPasswords: true,
      auditRetentionDays: 365,
      allowGuestCheckout: true
    },
    lastBackupAt: null
  };
}
function estimateDishCost(dish) {
  if (typeof dish.costPrice === "number" && dish.costPrice > 0) return dish.costPrice;
  return Number((dish.price * 0.31).toFixed(2));
}
function createSeedSuppliers() {
  return [
    { id: "sup-1", name: "Hudson Heritage Poultry", contactName: "Grace Chen", email: "orders@hudsonpoultry.example", phone: "+1 (845) 555-0102", category: "Poultry & Duck", leadTimeDays: 2, rating: 4.9 },
    { id: "sup-2", name: "Atlantic Shellfish Co.", contactName: "Thomas Grant", email: "desk@atlanticshell.example", phone: "+1 (207) 555-0144", category: "Live Seafood", leadTimeDays: 1, rating: 4.8 },
    { id: "sup-3", name: "Fujian Mountain Tea Imports", contactName: "Lin Shao", email: "tea@fujianimports.example", phone: "+1 (212) 555-0190", category: "Single-Estate Tea", leadTimeDays: 7, rating: 5 },
    { id: "sup-4", name: "Miyazaki Prime Purveyors", contactName: "Kenji Sato", email: "sales@miyazakiprime.example", phone: "+1 (212) 555-0171", category: "Wagyu & Beef", leadTimeDays: 3, rating: 4.9 }
  ];
}
function createSeedIngredients() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return [
    { id: "ing-duck", name: "Heritage Air-Dried Duck", sku: "POU-001", category: "Poultry", unit: "birds", stockQty: 14, reorderLevel: 8, unitCost: 26, supplierId: "sup-1", supplierName: "Hudson Heritage Poultry", linkedDishIds: ["dish-peking-duck"], autoDisableDish: true, lastRestockedAt: now },
    { id: "ing-crab-roe", name: "Golden Hairy Crab Roe", sku: "SEA-014", category: "Seafood", unit: "kg", stockQty: 2.1, reorderLevel: 2.5, unitCost: 118, supplierId: "sup-2", supplierName: "Atlantic Shellfish Co.", linkedDishIds: ["dish-xiaolongbao"], autoDisableDish: true, lastRestockedAt: now },
    { id: "ing-lobster", name: "Live Maine Lobster", sku: "SEA-002", category: "Seafood", unit: "kg", stockQty: 8.5, reorderLevel: 4, unitCost: 44, supplierId: "sup-2", supplierName: "Atlantic Shellfish Co.", linkedDishIds: ["dish-lobster-noodles"], autoDisableDish: true, lastRestockedAt: now },
    { id: "ing-wagyu", name: "A5 Miyazaki Wagyu Ribeye", sku: "BEF-009", category: "Beef", unit: "kg", stockQty: 1.4, reorderLevel: 2, unitCost: 165, supplierId: "sup-4", supplierName: "Miyazaki Prime Purveyors", linkedDishIds: ["dish-wagyu-mapo"], autoDisableDish: true, lastRestockedAt: now },
    { id: "ing-oolong", name: "Fenghuang Dancong Oolong", sku: "TEA-003", category: "Tea", unit: "kg", stockQty: 3.2, reorderLevel: 1.2, unitCost: 92, supplierId: "sup-3", supplierName: "Fujian Mountain Tea Imports", linkedDishIds: ["dish-phoenix-oolong"], autoDisableDish: false, lastRestockedAt: now },
    { id: "ing-pixian", name: "3-Year Pixian Bean Paste", sku: "PAN-021", category: "Pantry", unit: "jars", stockQty: 6, reorderLevel: 4, unitCost: 18, supplierName: "Fujian Mountain Tea Imports", linkedDishIds: ["dish-wagyu-mapo"], autoDisableDish: false, lastRestockedAt: now }
  ];
}
function createSeedPurchases() {
  const daysAgo = (d) => {
    const dt = /* @__PURE__ */ new Date();
    dt.setDate(dt.getDate() - d);
    return dt.toISOString();
  };
  return [
    { id: "pur-1", supplierId: "sup-1", supplierName: "Hudson Heritage Poultry", ingredientId: "ing-duck", ingredientName: "Heritage Air-Dried Duck", quantity: 20, unit: "birds", totalCost: 520, purchasedAt: daysAgo(5), notes: "Weekly orchard-wood roast allocation" },
    { id: "pur-2", supplierId: "sup-2", supplierName: "Atlantic Shellfish Co.", ingredientId: "ing-lobster", ingredientName: "Live Maine Lobster", quantity: 10, unit: "kg", totalCost: 440, purchasedAt: daysAgo(3) },
    { id: "pur-3", supplierId: "sup-4", supplierName: "Miyazaki Prime Purveyors", ingredientId: "ing-wagyu", ingredientName: "A5 Miyazaki Wagyu Ribeye", quantity: 3, unit: "kg", totalCost: 495, purchasedAt: daysAgo(8) }
  ];
}
function createSeedReviews() {
  const daysAgo = (d) => {
    const dt = /* @__PURE__ */ new Date();
    dt.setDate(dt.getDate() - d);
    return dt.toISOString();
  };
  return [
    { id: "rev-1", customerName: "Eleanor Lin", customerEmail: "evelyn.chen@example.com", dishId: "dish-xiaolongbao", dishName: "Crab Roe Xiaolongbao", rating: 5, comment: "Translucent pleats and remarkably clean crab broth. Paired effortlessly with Phoenix Oolong.", verified: true, status: "published", reply: "Thank you for visiting the morning courtyard, Eleanor.", createdAt: daysAgo(4) },
    { id: "rev-2", customerName: "David Halvorsen", customerEmail: "marcus.v@example.com", dishId: "dish-peking-duck", dishName: "Orchard-Wood Peking Duck", rating: 5, comment: "Glass-crisp skin carved with theater and calm precision. Best duck service in SoHo.", verified: true, status: "published", createdAt: daysAgo(2) },
    { id: "rev-3", customerName: "Sora Takahashi", customerEmail: "sora.t@example.com", dishId: "dish-wagyu-mapo", dishName: "Seared Wagyu Mapo Tofu", rating: 4, comment: "Silken tofu and fragrant green peppercorns shine. Would appreciate slightly warmer spice on the bold setting.", verified: true, status: "published", createdAt: daysAgo(1) }
  ];
}
function createSeedExpenses() {
  const dateAgo = (d) => {
    const dt = /* @__PURE__ */ new Date();
    dt.setDate(dt.getDate() - d);
    return dt.toISOString().slice(0, 10);
  };
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return [
    { id: "exp-1", category: "ingredients", vendor: "Hudson Heritage Poultry", description: "Weekly duck & poultry delivery", amount: 520, date: dateAgo(5), paymentMethod: "bank", createdAt: now },
    { id: "exp-2", category: "ingredients", vendor: "Atlantic Shellfish Co.", description: "Live lobster & crab roe restock", amount: 440, date: dateAgo(3), paymentMethod: "card", createdAt: now },
    { id: "exp-3", category: "utilities", vendor: "ConEdison & Gas", description: "Wok line gas & dining room power", amount: 310, date: dateAgo(6), paymentMethod: "bank", createdAt: now },
    { id: "exp-4", category: "marketing", vendor: "Mercer Print Studio", description: "Seasonal autumn tasting cards", amount: 185, date: dateAgo(4), paymentMethod: "card", createdAt: now },
    { id: "exp-5", category: "delivery", vendor: "Thermal Pack Supply", description: "Stoneware-grade takeout boxes", amount: 140, date: dateAgo(1), paymentMethod: "card", createdAt: now }
  ];
}
function createSeedRefunds() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return [
    { id: "ref-1", orderId: "ord-seed-3", orderNumber: "QL-1043", customerName: "Sora Takahashi", amount: 14, reason: "Missing osmanthus syrup vial on delivery", status: "pending", createdAt: now }
  ];
}
function createSeedCampaigns() {
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  return [
    {
      id: "cmp-autumn",
      name: "Autumn Harvest Privilege",
      channel: "banner",
      status: "active",
      headline: "15% off online orders over $60 with AUTUMN15",
      couponCode: "AUTUMN15",
      targetSegment: "all",
      startDate: today,
      endDate: nextMonth,
      impressions: 0,
      clicks: 0,
      conversions: 1,
      budget: 600,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    },
    {
      id: "cmp-welcome",
      name: "Courtyard First Delivery",
      channel: "popup",
      status: "scheduled",
      headline: "$20 off your first delivery order over $100",
      couponCode: "COURTYARD20",
      targetSegment: "new",
      startDate: today,
      endDate: nextMonth,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      budget: 450,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    }
  ];
}
function createSeedNewsletter() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return [
    { id: "nl-1", email: "evelyn.chen@example.com", name: "Evelyn Chen", source: "checkout", status: "subscribed", subscribedAt: now },
    { id: "nl-2", email: "hannah.wu@example.com", name: "Hannah Wu", source: "footer", status: "subscribed", subscribedAt: now }
  ];
}
function createSeedLoyalty() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return [
    { id: "loy-1", email: "evelyn.chen@example.com", name: "Evelyn Chen", points: 720, tier: "Celadon", lifetimeSpent: 143.72, ordersCount: 1, updatedAt: now },
    { id: "loy-2", email: "daniel.park@example.com", name: "Daniel Park", points: 1143, tier: "Celadon", lifetimeSpent: 228.64, ordersCount: 1, updatedAt: now },
    { id: "loy-3", email: "marcus.v@example.com", name: "Marcus Vance", points: 583, tier: "Celadon", lifetimeSpent: 116.61, ordersCount: 1, updatedAt: now }
  ];
}
function createSeedMediaLibrary() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return [
    { id: "med-1", url: "/src/assets/images/hero_dining_room_1797610729316.jpg", filename: "hero_dining_room_1797610729316.jpg", label: "Bamboo Courtyard Dining Room", alt: "Q\u012Bngl\xEDn House dining room overlooking bamboo courtyard", folder: "hero", mimeType: "image/jpeg", uploadedAt: now },
    { id: "med-2", url: "/src/assets/images/dish_peking_duck_1797610730190.jpg", filename: "dish_peking_duck_1797610730190.jpg", label: "Orchard-Wood Peking Duck", alt: "Lacquered Peking duck served tableside", folder: "dishes", mimeType: "image/jpeg", uploadedAt: now },
    { id: "med-3", url: "/src/assets/images/dish_xiaolongbao_1797610730283.jpg", filename: "dish_xiaolongbao_1797610730283.jpg", label: "Crab Roe Xiaolongbao", alt: "Steaming bamboo basket of xiaolongbao", folder: "dishes", mimeType: "image/jpeg", uploadedAt: now },
    { id: "med-4", url: "/src/assets/images/dish_lobster_noodles_1797610730336.jpg", filename: "dish_lobster_noodles_1797610730336.jpg", label: "Braised Lobster Yi Mein", alt: "Wok-seared lobster noodles", folder: "dishes", mimeType: "image/jpeg", uploadedAt: now },
    { id: "med-5", url: "/src/assets/images/dish_wagyu_mapo_1797610731232.jpg", filename: "dish_wagyu_mapo_1797610731232.jpg", label: "Seared Wagyu Mapo Tofu", alt: "Wagyu mapo tofu in stoneware", folder: "dishes", mimeType: "image/jpeg", uploadedAt: now },
    { id: "med-6", url: "/src/assets/images/chef_portrait_1797610731605.jpg", filename: "chef_portrait_1797610731605.jpg", label: "Executive Chef Liang Wei", alt: "Chef Liang Wei portrait", folder: "team", mimeType: "image/jpeg", uploadedAt: now }
  ];
}
function createSeedNotifications() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return [
    { id: "ntf-1", category: "order", severity: "info", title: "New Order QL-1045", message: "Daniel Park placed a $228.64 delivery order (Whole Peking Duck + Lobster Yi Mein).", read: false, entityRoute: "live-orders", createdAt: now },
    { id: "ntf-2", category: "inventory", severity: "warning", title: "Low Stock: A5 Miyazaki Wagyu", message: "1.4 kg remaining (reorder threshold: 2.0 kg).", read: false, entityRoute: "inventory", createdAt: now },
    { id: "ntf-3", category: "inventory", severity: "warning", title: "Low Stock: Golden Hairy Crab Roe", message: "2.1 kg remaining (reorder threshold: 2.5 kg).", read: false, entityRoute: "inventory", createdAt: now },
    { id: "ntf-4", category: "refund", severity: "critical", title: "Pending Refund Request", message: "Sora Takahashi requested $14.00 refund on QL-1043.", read: false, entityRoute: "refunds", createdAt: now }
  ];
}
function createSeedAuditLogs() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return [
    { id: "aud-1", actorId: "system", actorName: "System Bootstrap", actorRole: "super_admin", action: "INITIALIZE_CMS", entity: "cms", details: "Published initial Q\u012Bngl\xEDn House CMS configuration (v1) and 4 time-based themes.", createdAt: now }
  ];
}

// server/auth.ts
var SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
var TOKEN_TTL_MS = 1e3 * 60 * 60 * 24 * 7;
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}
function constantTimeEqualString(a, b) {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  const maxLen = Math.max(bufA.length, bufB.length);
  const paddedA = Buffer.alloc(maxLen);
  const paddedB = Buffer.alloc(maxLen);
  bufA.copy(paddedA);
  bufB.copy(paddedB);
  return bufA.length === bufB.length && crypto.timingSafeEqual(paddedA, paddedB);
}
function createSessionToken(payload) {
  const fullPayload = {
    ...payload,
    exp: Date.now() + TOKEN_TTL_MS
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
function verifySessionToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  if (!constantTimeEqualString(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!decoded || typeof decoded.exp !== "number" || decoded.exp < Date.now()) {
      return null;
    }
    if (!decoded.sub || !decoded.email || decoded.role !== "customer" && decoded.role !== "admin") {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}
function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return token.length > 0 ? token : null;
}
function attachOptionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (token) {
    const payload = verifySessionToken(token);
    if (payload) req.auth = payload;
  }
  next();
}
function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: "Your session has expired. Please sign in again." });
    return;
  }
  req.auth = payload;
  next();
}
function getEffectivePermissions(auth) {
  if (!auth || auth.role !== "admin") return [];
  if (auth.adminRole === "super_admin" || !auth.adminRole) {
    return ROLE_DEFAULT_PERMISSIONS.super_admin;
  }
  if (Array.isArray(auth.permissions) && auth.permissions.length > 0) {
    return auth.permissions;
  }
  return ROLE_DEFAULT_PERMISSIONS[auth.adminRole] || [];
}
function hasPermission(auth, permission) {
  if (!auth || auth.role !== "admin") return false;
  if (auth.adminRole === "super_admin" || !auth.adminRole) return true;
  return getEffectivePermissions(auth).includes(permission);
}
function requireAdmin(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: "Admin authentication required." });
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload || payload.role !== "admin") {
    res.status(403).json({ error: "Admin privileges required." });
    return;
  }
  req.auth = payload;
  next();
}
function requirePermission(permission) {
  return (req, res, next) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: "Admin authentication required." });
      return;
    }
    const payload = verifySessionToken(token);
    if (!payload || payload.role !== "admin") {
      res.status(403).json({ error: "Admin privileges required." });
      return;
    }
    if (!hasPermission(payload, permission)) {
      res.status(403).json({ error: `Permission denied: requires ${permission}.` });
      return;
    }
    req.auth = payload;
    next();
  };
}

// server/store.ts
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto2 from "node:crypto";

// server/events.ts
var clients = /* @__PURE__ */ new Set();
function addEventClient(res) {
  clients.add(res);
  res.on("close", () => {
    clients.delete(res);
  });
}
function broadcastAdminEvent(event, payload) {
  const data = `event: ${event}
data: ${JSON.stringify(payload)}

`;
  for (const client of clients) {
    try {
      client.write(data);
    } catch {
      clients.delete(client);
    }
  }
}

// server/store.ts
var IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
var SEED_STORE_PATH = path.resolve(process.cwd(), "data", "store.json");
var DATA_DIR = IS_VERCEL ? path.join(os.tmpdir(), "qinglin-data") : path.resolve(process.cwd(), "data");
var STORE_PATH = path.resolve(DATA_DIR, "store.json");
function toPublicUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    addresses: u.addresses,
    favorites: u.favorites,
    createdAt: u.createdAt
  };
}
function daysAgoIso(daysAgo, hour = 19, minute = 15) {
  const d = /* @__PURE__ */ new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}
function daysAheadDate(daysAhead) {
  const d = /* @__PURE__ */ new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}
var INITIAL_CATEGORIES = [
  { id: "signature-starters", name: "Signature Starters", chineseName: "\u524D\u83DC", description: "Chilled botanicals, cured delicacies, and crisp first impressions." },
  { id: "traditional-soups", name: "Traditional Soups", chineseName: "\u6C64\u7FB9", description: "Double-boiled broths clarified over gentle overnight fire." },
  { id: "handmade-dumplings", name: "Handmade Dumplings", chineseName: "\u70B9\u5FC3", description: "Eighteen-fold pleats folded to order each morning." },
  { id: "wok-fried-noodles", name: "Wok-Fried Noodles", chineseName: "\u7092\u9762", description: "High-heat wok hei tossing hand-pulled egg noodles and aromatics." },
  { id: "signature-fried-rice", name: "Signature Fried Rice", chineseName: "\u7092\u996D", description: "Aged jasmine grains separated cleanly over roaring flame." },
  { id: "chinese-chicken", name: "Chinese Chicken", chineseName: "\u79BD\u9994", description: "Free-range heritage poultry lacquered, poached, or crisp-fried." },
  { id: "premium-beef", name: "Premium Beef", chineseName: "\u725B\u8089", description: "Dry-aged cuts and marbled Wagyu paired with fermented sauces." },
  { id: "seafood-selection", name: "Seafood Selection", chineseName: "\u6D77\u5473", description: "Live tank lobster, wild turbot, and seasonal coastal harvests." },
  { id: "vegetarian-collection", name: "Vegetarian Collection", chineseName: "\u7D20\u81B3", description: "Mountain mushrooms, silken house tofu, and orchard greens." },
  { id: "chefs-signature", name: "Chef's Signature", chineseName: "\u4E3B\u53A8", description: "House-defining dishes developed by Chef Liang Wei." },
  { id: "desserts", name: "Desserts", chineseName: "\u751C\u54C1", description: "Delicate floral infusions, black sesame, and chilled stone fruit." },
  { id: "beverages", name: "Beverages", chineseName: "\u8336\u996E", description: "Single-origin mountain oolongs, baijiu pairings, and zero-proof infusions." }
];
var INITIAL_MENU = [
  {
    id: "dish-peking-duck",
    name: "Orchard-Wood Peking Duck",
    chineseName: "\u679C\u6728\u70E4\u9E2D",
    category: "chefs-signature",
    description: "Air-dried for 48 hours and roasted over applewood until glassy crisp. Carved tableside with lotus pancakes, scallion brushes, and 5-year aged plum glaze.",
    price: 88,
    image: "/src/assets/images/dish_peking_duck_1797610730190.jpg",
    artVariant: "lacquer",
    ingredients: ["Heritage duck", "Applewood smoke", "Maltose glaze", "Mandarin pancakes", "Scallion", "Aged plum sauce"],
    dietary: [],
    spiceLevel: 0,
    featured: true,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 28,
    customizations: [
      {
        id: "portion",
        name: "Service Size",
        required: true,
        options: [
          { id: "half", label: "Half Duck (2 Guests)", priceDelta: 0 },
          { id: "whole", label: "Whole Duck (4 Guests)", priceDelta: 68 }
        ]
      },
      {
        id: "pairing",
        name: "Condiment Addition",
        options: [
          { id: "classic", label: "Classic Plum & Scallion", priceDelta: 0 },
          { id: "caviar", label: "Oscietra Caviar Skin Bite", priceDelta: 34 }
        ]
      }
    ]
  },
  {
    id: "dish-xiaolongbao",
    name: "Crab Roe Xiaolongbao",
    chineseName: "\u87F9\u7C89\u5C0F\u7B3C",
    category: "handmade-dumplings",
    description: "Translucent 18-fold wrappers enveloping golden hairy-crab broth and heritage pork. Served steaming in seasoned bamboo with aged Zhenjiang vinegar and young ginger.",
    price: 22,
    image: "/src/assets/images/dish_xiaolongbao_1797610730283.jpg",
    artVariant: "bamboo",
    ingredients: ["Fresh crab roe", "Pork aspic broth", "Wheat pastry", "Zhenjiang black vinegar", "Young ginger"],
    dietary: ["Shellfish"],
    spiceLevel: 0,
    featured: true,
    popular: true,
    seasonal: true,
    available: true,
    prepTimeMins: 14,
    customizations: [
      {
        id: "count",
        name: "Basket Size",
        required: true,
        options: [
          { id: "6pc", label: "6 Pieces", priceDelta: 0 },
          { id: "10pc", label: "10 Pieces", priceDelta: 12 }
        ]
      }
    ]
  },
  {
    id: "dish-lobster-noodles",
    name: "Braised Lobster Yi Mein",
    chineseName: "\u9F99\u867E\u4F0A\u9762",
    category: "wok-fried-noodles",
    description: "Poached Maine lobster tossed in roaring wok heat with springy braised egg noodles, charred baby bok choy, spring onion oil, and ginger ribbons.",
    price: 54,
    image: "/src/assets/images/dish_lobster_noodles_1797610730336.jpg",
    artVariant: "celadon",
    ingredients: ["Maine lobster", "Artisanal yi mein noodles", "Scallion oil", "Baby bok choy", "Aged superior soy"],
    dietary: ["Shellfish"],
    spiceLevel: 0,
    featured: true,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 18,
    customizations: [
      {
        id: "style",
        name: "Preparation Style",
        required: true,
        options: [
          { id: "ginger-scallion", label: "Ginger & Scallion Oil", priceDelta: 0 },
          { id: "xo", label: "House Scallop XO Sauce", priceDelta: 9 }
        ]
      }
    ]
  },
  {
    id: "dish-wagyu-mapo",
    name: "Seared Wagyu Mapo Tofu",
    chineseName: "\u548C\u725B\u9EBB\u5A46\u8C46\u8150",
    category: "premium-beef",
    description: "Custard-soft house tofu folded with seared A5 Miyazaki Wagyu cubes in three-year fermented Pixian bean oil and crushed green Hanyuan peppercorns.",
    price: 42,
    image: "/src/assets/images/dish_wagyu_mapo_1797610731232.jpg",
    artVariant: "plum",
    ingredients: ["A5 Wagyu beef", "Silken house tofu", "Pixian doubanjiang", "Green Sichuan peppercorn", "Leek greens"],
    dietary: [],
    spiceLevel: 2,
    featured: true,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 16,
    customizations: [
      {
        id: "heat",
        name: "Peppercorn & Heat",
        required: true,
        options: [
          { id: "mild", label: "Gentle Aroma", priceDelta: 0 },
          { id: "medium", label: "Classic Numbing", priceDelta: 0 },
          { id: "bold", label: "Sichuan Bold", priceDelta: 0 }
        ]
      },
      {
        id: "rice",
        name: "Accompaniment",
        options: [
          { id: "none", label: "Dish Only", priceDelta: 0 },
          { id: "wuchang", label: "Steamed Wuchang Rice", priceDelta: 5 }
        ]
      }
    ]
  },
  {
    id: "dish-smashed-cucumber",
    name: "Smoked Garlic Persian Cucumber",
    chineseName: "\u624B\u62CD\u9EC4\u74DC",
    category: "signature-starters",
    description: "Chilled heirloom cucumbers gently bruised and dressed with cold-pressed toasted sesame oil, white balsamic vinegar, and crisp roasted chili flakes.",
    price: 14,
    artVariant: "celadon",
    ingredients: ["Persian cucumber", "Black garlic", "Toasted sesame oil", "Chinkiang vinegar", "Chili threads"],
    dietary: ["Vegetarian", "Vegan", "Gluten-Free"],
    spiceLevel: 1,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 8
  },
  {
    id: "dish-drunken-abalone",
    name: "Shaoxing Drunken Abalone",
    chineseName: "\u82B1\u96D5\u9189\u9C8D\u9C7C",
    category: "signature-starters",
    description: "Wild Pacific abalone poached gently and cured overnight in 15-year aged Shaoxing yellow wine, goji berry, and citrus peel.",
    price: 34,
    artVariant: "porcelain",
    ingredients: ["Wild abalone", "15-year Shaoxing wine", "Goji berry", "Tangerine peel", "Rock sugar"],
    dietary: ["Shellfish", "Gluten-Free"],
    spiceLevel: 0,
    featured: false,
    popular: false,
    seasonal: true,
    available: true,
    prepTimeMins: 10
  },
  {
    id: "dish-matsutake-consomme",
    name: "Double-Boiled Matsutake Broth",
    chineseName: "\u677E\u8338\u6E05\u9E21\u6C64",
    category: "traditional-soups",
    description: "Crystal-clear chicken consomm\xE9 steamed for six hours in Yixing clay with Yunnan matsutake mushrooms and lotus seed.",
    price: 26,
    artVariant: "tea",
    ingredients: ["Yunnan matsutake", "Free-range hen", "Lotus seed", "Dried scallop", "Mountain spring water"],
    dietary: ["Gluten-Free"],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: true,
    available: true,
    prepTimeMins: 12
  },
  {
    id: "dish-hot-sour-soup",
    name: "Imperial Black Pepper Soup",
    chineseName: "\u7425\u73C0\u9178\u8FA3\u7FB9",
    category: "traditional-soups",
    description: "Silken ribbons of bamboo shoot, wood-ear mushroom, heirloom tofu, and poached egg finished with aged Shanxi vinegar and freshly cracked white pepper.",
    price: 18,
    artVariant: "lacquer",
    ingredients: ["Bamboo shoots", "Black wood-ear", "Silken tofu", "Shanxi mature vinegar", "White pepper"],
    dietary: ["Vegetarian"],
    spiceLevel: 1,
    featured: false,
    popular: false,
    seasonal: false,
    available: true,
    prepTimeMins: 10
  },
  {
    id: "dish-truffle-har-gow",
    name: "Black Truffle Crystal Har Gow",
    chineseName: "\u9ED1\u677E\u9732\u867E\u997A",
    category: "handmade-dumplings",
    description: "Delicate jade-tinted starch parcels filled with wild sweet shrimp, crisp water chestnut, and shaved Perigord truffle.",
    price: 24,
    artVariant: "porcelain",
    ingredients: ["Wild shrimp", "Black truffle", "Water chestnut", "Wheat starch", "Bamboo shoot"],
    dietary: ["Shellfish"],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 14
  },
  {
    id: "dish-dan-dan",
    name: "Hand-Cut Sesame Dan Dan",
    chineseName: "\u624B\u5DE5\u62C5\u62C5\u9762",
    category: "wok-fried-noodles",
    description: "Alkaline house noodles cloaked in stone-ground white sesame paste, crispy preserved mustard greens, roasted peanut crumble, and fragrant chili oil.",
    price: 21,
    artVariant: "plum",
    ingredients: ["Hand-cut wheat noodles", "White sesame paste", "Ya cai mustard greens", "Peanut", "Sichuan chili oil"],
    dietary: ["Vegetarian", "Contains Nuts"],
    spiceLevel: 2,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 12
  },
  {
    id: "dish-yangzhou-rice",
    name: "Golden Egg & Conpoy Fried Rice",
    chineseName: "\u7476\u67F1\u91D1\u94F6\u7092\u996D",
    category: "signature-fried-rice",
    description: "Each grain of heirloom jasmine rice gilded in free-range duck egg yolk and wok-seared with Hokkaido dried scallop, snow pea tips, and spring onion.",
    price: 26,
    artVariant: "bamboo",
    ingredients: ["Jasmine rice", "Hokkaido conpoy", "Duck egg yolk", "Snow pea shoots", "Shallot"],
    dietary: ["Shellfish", "Gluten-Free"],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 14
  },
  {
    id: "dish-truffle-rice",
    name: "Wild Morel Claypot Rice",
    chineseName: "\u7F8A\u809A\u83CC\u7172\u4ED4\u996D",
    category: "signature-fried-rice",
    description: "Crisped golden crust at the base of a stoneware pot layered with braised morels, king oyster mushrooms, and sweet soy emulsion.",
    price: 29,
    artVariant: "tea",
    ingredients: ["Morel mushrooms", "King oyster", "Claypot rice", "Baby greens", "Sweet aged soy"],
    dietary: ["Vegetarian", "Vegan"],
    spiceLevel: 0,
    featured: false,
    popular: false,
    seasonal: true,
    available: true,
    prepTimeMins: 22
  },
  {
    id: "dish-tea-smoked-chicken",
    name: "Longjing Tea-Smoked Chicken",
    chineseName: "\u9F99\u4E95\u8336\u9999\u9E21",
    category: "chinese-chicken",
    description: "Heritage pasture chicken gently steamed then cold-smoked over West Lake Dragon Well tea leaves and cedarwood shavings.",
    price: 34,
    discountPrice: 29,
    artVariant: "celadon",
    ingredients: ["Pasture chicken", "Longjing tea leaves", "Cedar smoke", "Star anise", "Five-spice salt"],
    dietary: ["Gluten-Free"],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 18
  },
  {
    id: "dish-kung-pao-chicken",
    name: "Lychee & Cashew Kung Pao",
    chineseName: "\u8354\u679D\u5BAB\u4FDD\u9E21\u4E01",
    category: "chinese-chicken",
    description: "Velveted chicken thigh charred over high flame with sun-dried Facing Heaven chilies, roasted heirloom cashews, and black-vinegar lychee glaze.",
    price: 28,
    artVariant: "lacquer",
    ingredients: ["Chicken thigh", "Roasted cashews", "Facing Heaven chilies", "Lychee glaze", "Scallion whites"],
    dietary: ["Contains Nuts"],
    spiceLevel: 2,
    featured: false,
    popular: false,
    seasonal: false,
    available: true,
    prepTimeMins: 15
  },
  {
    id: "dish-black-pepper-short-rib",
    name: "Charcoal Black Pepper Short Rib",
    chineseName: "\u9ED1\u6912\u96EA\u82B1\u725B\u5C0F\u6392",
    category: "premium-beef",
    description: "Slow-braised boneless beef short rib finished on binchotan charcoal with Sarawak cracked black peppercorn, roasted garlic, and Shaoxing reduction.",
    price: 49,
    artVariant: "lacquer",
    ingredients: ["Prime beef short rib", "Sarawak black pepper", "Binchotan char", "Shaoxing reduction", "Honey shallots"],
    dietary: [],
    spiceLevel: 1,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 22
  },
  {
    id: "dish-steamed-turbot",
    name: "Cantonese Steamed Wild Turbot",
    chineseName: "\u6E05\u84B8\u591A\u5B9D\u9C7C",
    category: "seafood-selection",
    description: "Fillet of coastal wild turbot steamed precisely with julienned spring ginger, mountain scallions, and sizzling cold-pressed peanut oil.",
    price: 56,
    artVariant: "porcelain",
    ingredients: ["Wild turbot", "Young ginger", "Spring scallion", "First-press soy", "Coriander stem"],
    dietary: ["Gluten-Free"],
    spiceLevel: 0,
    featured: false,
    popular: false,
    seasonal: true,
    available: true,
    prepTimeMins: 20
  },
  {
    id: "dish-braised-eggplant",
    name: "Aged Vinegar Charred Eggplant",
    chineseName: "\u9C7C\u9999\u70AD\u70E4\u8304\u5B50",
    category: "vegetarian-collection",
    description: "Silken Japanese eggplant blistered whole and glazed with aromatic sweet-sour garlic reduction, pickled chili, and fresh Thai basil.",
    price: 20,
    artVariant: "plum",
    ingredients: ["Japanese eggplant", "Pickled red chili", "Sweet black vinegar", "Garlic confit", "Thai basil"],
    dietary: ["Vegetarian", "Vegan", "Gluten-Free"],
    spiceLevel: 1,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 14
  },
  {
    id: "dish-jade-bok-choy",
    name: "Wok-Blistered Baby Bok Choy",
    chineseName: "\u849C\u84C9\u869D\u6CB9\u83DC\u5FC3",
    category: "vegetarian-collection",
    description: "Organic courtyard bok choy seared in garlic-infused oil and finished with delicate shiitake essence.",
    price: 16,
    artVariant: "bamboo",
    ingredients: ["Baby bok choy", "Crisped garlic", "Shiitake essence", "Cold-pressed oil"],
    dietary: ["Vegetarian", "Vegan", "Gluten-Free"],
    spiceLevel: 0,
    featured: false,
    popular: false,
    seasonal: false,
    available: true,
    prepTimeMins: 8
  },
  {
    id: "dish-osmanthus-jelly",
    name: "Osmanthus & Pear Chilled Jelly",
    chineseName: "\u6842\u82B1\u96EA\u68A8\u51BB",
    category: "desserts",
    description: "Translucent autumn osmanthus blossom gel suspending poached Asian pear ribbons and toasted white almond milk cream.",
    price: 14,
    artVariant: "porcelain",
    ingredients: ["Osmanthus blossoms", "Asian pear", "Raw honey", "Sweet almond cream"],
    dietary: ["Vegetarian", "Gluten-Free", "Contains Nuts"],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: true,
    available: true,
    prepTimeMins: 6
  },
  {
    id: "dish-sesame-tangyuan",
    name: "Warm Black Sesame Tangyuan",
    chineseName: "\u9ED1\u829D\u9EBB\u6C64\u5706",
    category: "desserts",
    description: "Hand-rolled glutinous rice pearls filled with molten roasted black sesame praline, bathed in lightly spiced ginger-rock sugar tea.",
    price: 13,
    artVariant: "lacquer",
    ingredients: ["Black sesame", "Glutinous rice flour", "Old ginger", "Amber rock sugar"],
    dietary: ["Vegetarian", "Vegan", "Gluten-Free"],
    spiceLevel: 0,
    featured: false,
    popular: false,
    seasonal: false,
    available: true,
    prepTimeMins: 10
  },
  {
    id: "dish-phoenix-oolong",
    name: "Phoenix Honey Orchid Oolong",
    chineseName: "\u51E4\u51F0\u5355\u4E1B",
    category: "beverages",
    description: "Single-estate Guangdong mountain oolong steeped gongfu style, expressing notes of wild lychee, roasted orchid, and warm stone.",
    price: 15,
    artVariant: "tea",
    ingredients: ["Whole-leaf Fenghuang Dancong", "Filtered mountain spring water"],
    dietary: ["Vegetarian", "Vegan", "Gluten-Free"],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: false,
    available: true,
    prepTimeMins: 5
  },
  {
    id: "dish-yuzu-plum-fizz",
    name: "Smoked Plum & Yuzu Spritz",
    chineseName: "\u9178\u6885\u67DA\u5B50\u996E",
    category: "beverages",
    description: "House-brewed sour smoked plum elixir balanced with cold-pressed yuzu juice, green shiso leaf, and fine sparkling mineral water.",
    price: 12,
    artVariant: "celadon",
    ingredients: ["Smoked umeboshi plum", "Yuzu juice", "Green shiso", "Sparkling water"],
    dietary: ["Vegetarian", "Vegan", "Gluten-Free"],
    spiceLevel: 0,
    featured: false,
    popular: true,
    seasonal: true,
    available: true,
    prepTimeMins: 4
  }
];
var INITIAL_TABLES = [
  { id: "t-1", code: "C1", name: "Bamboo Window Two-Top", zone: "Courtyard", capacity: 2, available: true },
  { id: "t-2", code: "C2", name: "Garden Lantern Table", zone: "Courtyard", capacity: 4, available: true },
  { id: "t-3", code: "C3", name: "Reflecting Pool Four-Top", zone: "Courtyard", capacity: 4, available: true },
  { id: "t-4", code: "M1", name: "Celadon Gallery Table", zone: "Main Hall", capacity: 4, available: true },
  { id: "t-5", code: "M2", name: "Chef Counter Seating", zone: "Main Hall", capacity: 2, available: true },
  { id: "t-6", code: "M3", name: "Smoked Oak Round Table", zone: "Main Hall", capacity: 6, available: true },
  { id: "t-7", code: "T1", name: "Oolong Pavilion Alcove", zone: "Tea Room", capacity: 4, available: true },
  { id: "t-8", code: "P1", name: "The Jade Salon (Private)", zone: "Private Suite", capacity: 10, available: true }
];
var INITIAL_COUPONS = [
  {
    id: "cp-1",
    code: "AUTUMN15",
    description: "15% off seasonal tasting & online orders over $60",
    type: "percent",
    value: 15,
    minOrder: 60,
    active: true,
    usageCount: 24,
    expiresAt: daysAheadDate(60)
  },
  {
    id: "cp-2",
    code: "COURTYARD20",
    description: "$20 off your first dining house delivery over $100",
    type: "fixed",
    value: 20,
    minOrder: 100,
    active: true,
    usageCount: 11,
    expiresAt: daysAheadDate(90)
  }
];
var INITIAL_SETTINGS = {
  name: "Q\u012Bngl\xEDn House",
  chineseName: "\u9752\u6797\u8F69",
  tagline: "Contemporary Cantonese & Huaiyang Dining House",
  address: "418 Mercer Courtyard, West SoHo",
  city: "New York, NY 10012",
  phone: "+1 (212) 555-0194",
  email: "reservations@qinglinhouse.com",
  currency: "USD",
  taxRate: 0.08875,
  deliveryFee: 8,
  freeDeliveryThreshold: 95,
  hours: {
    morning: "08:00 \u2013 11:30 (Dim Sum & Tea)",
    lunch: "12:00 \u2013 16:30 (Courtyard Lunch)",
    evening: "17:00 \u2013 22:30 (Evening Tasting)",
    weekend: "09:00 \u2013 23:00 (All-Day Service)"
  },
  promoBanner: {
    enabled: true,
    headline: "Autumn Harvest Menu Now Serving",
    subtext: "Complimentary Phoenix Oolong pairing on evening reservations, or 15% off pickup over $60 with AUTUMN15.",
    couponCode: "AUTUMN15"
  }
};
function createSeedStore() {
  const sampleOrders = [
    {
      id: "ord-seed-1",
      orderNumber: "QL-1041",
      customerName: "Evelyn Chen",
      customerEmail: "evelyn.chen@example.com",
      customerPhone: "+1 (212) 555-0122",
      type: "delivery",
      address: "82 Crosby St, Apt 4B, New York, NY",
      items: [
        { menuItemId: "dish-peking-duck", name: "Orchard-Wood Peking Duck", unitPrice: 88, quantity: 1, selectedOptions: { Service: "Half Duck" } },
        { menuItemId: "dish-xiaolongbao", name: "Crab Roe Xiaolongbao", unitPrice: 22, quantity: 2, selectedOptions: { Basket: "6 Pieces" } }
      ],
      subtotal: 132,
      discount: 0,
      deliveryFee: 0,
      tax: 11.72,
      total: 143.72,
      paymentMethod: "card",
      paymentStatus: "paid",
      status: "completed",
      createdAt: daysAgoIso(6, 19, 10),
      updatedAt: daysAgoIso(6, 20, 5)
    },
    {
      id: "ord-seed-2",
      orderNumber: "QL-1042",
      customerName: "Marcus Vance",
      customerEmail: "marcus.v@example.com",
      customerPhone: "+1 (212) 555-0138",
      type: "pickup",
      items: [
        { menuItemId: "dish-lobster-noodles", name: "Braised Lobster Yi Mein", unitPrice: 54, quantity: 1, selectedOptions: {} },
        { menuItemId: "dish-wagyu-mapo", name: "Seared Wagyu Mapo Tofu", unitPrice: 42, quantity: 1, selectedOptions: {} },
        { menuItemId: "dish-phoenix-oolong", name: "Phoenix Honey Orchid Oolong", unitPrice: 15, quantity: 2, selectedOptions: {} }
      ],
      subtotal: 126,
      discount: 18.9,
      couponCode: "AUTUMN15",
      deliveryFee: 0,
      tax: 9.51,
      total: 116.61,
      paymentMethod: "apple_pay",
      paymentStatus: "paid",
      status: "completed",
      createdAt: daysAgoIso(4, 18, 40),
      updatedAt: daysAgoIso(4, 19, 12)
    },
    {
      id: "ord-seed-3",
      orderNumber: "QL-1043",
      customerName: "Sora Takahashi",
      customerEmail: "sora.t@example.com",
      customerPhone: "+1 (212) 555-0164",
      type: "delivery",
      address: "215 Lafayette St, New York, NY",
      items: [
        { menuItemId: "dish-black-pepper-short-rib", name: "Charcoal Black Pepper Short Rib", unitPrice: 49, quantity: 1, selectedOptions: {} },
        { menuItemId: "dish-yangzhou-rice", name: "Golden Egg & Conpoy Fried Rice", unitPrice: 26, quantity: 1, selectedOptions: {} },
        { menuItemId: "dish-osmanthus-jelly", name: "Osmanthus & Pear Chilled Jelly", unitPrice: 14, quantity: 2, selectedOptions: {} }
      ],
      subtotal: 103,
      discount: 0,
      deliveryFee: 0,
      tax: 9.14,
      total: 112.14,
      paymentMethod: "card",
      paymentStatus: "paid",
      status: "completed",
      createdAt: daysAgoIso(2, 20, 15),
      updatedAt: daysAgoIso(2, 21, 0)
    },
    {
      id: "ord-seed-4",
      orderNumber: "QL-1044",
      customerName: "Clara Lindqvist",
      customerEmail: "clara.l@example.com",
      customerPhone: "+1 (212) 555-0177",
      type: "pickup",
      items: [
        { menuItemId: "dish-xiaolongbao", name: "Crab Roe Xiaolongbao", unitPrice: 22, quantity: 2, selectedOptions: {} },
        { menuItemId: "dish-tea-smoked-chicken", name: "Longjing Tea-Smoked Chicken", unitPrice: 29, quantity: 1, selectedOptions: {} },
        { menuItemId: "dish-braised-eggplant", name: "Aged Vinegar Charred Eggplant", unitPrice: 20, quantity: 1, selectedOptions: {} }
      ],
      subtotal: 93,
      discount: 0,
      deliveryFee: 0,
      tax: 8.25,
      total: 101.25,
      paymentMethod: "card",
      paymentStatus: "paid",
      status: "preparing",
      createdAt: daysAgoIso(0, 12, 20),
      updatedAt: daysAgoIso(0, 12, 25)
    },
    {
      id: "ord-seed-5",
      orderNumber: "QL-1045",
      customerName: "Daniel Park",
      customerEmail: "daniel.park@example.com",
      customerPhone: "+1 (212) 555-0181",
      type: "delivery",
      address: "140 Wooster St, New York, NY",
      items: [
        { menuItemId: "dish-peking-duck", name: "Orchard-Wood Peking Duck", unitPrice: 156, quantity: 1, selectedOptions: { Service: "Whole Duck" } },
        { menuItemId: "dish-lobster-noodles", name: "Braised Lobster Yi Mein", unitPrice: 54, quantity: 1, selectedOptions: {} }
      ],
      subtotal: 210,
      discount: 0,
      deliveryFee: 0,
      tax: 18.64,
      total: 228.64,
      paymentMethod: "card",
      paymentStatus: "paid",
      status: "pending",
      createdAt: daysAgoIso(0, 13, 5),
      updatedAt: daysAgoIso(0, 13, 5)
    }
  ];
  const sampleReservations = [
    {
      id: "res-seed-1",
      confirmationCode: "QLR-8821",
      guestName: "Hannah Wu",
      guestEmail: "hannah.wu@example.com",
      guestPhone: "+1 (212) 555-0141",
      date: daysAheadDate(0),
      time: "19:00",
      guests: 4,
      tableId: "t-2",
      tableName: "Garden Lantern Table",
      zone: "Courtyard",
      occasion: "Anniversary",
      specialRequests: "Window seat near the bamboo courtyard if possible.",
      status: "confirmed",
      createdAt: daysAgoIso(2, 14, 0)
    },
    {
      id: "res-seed-2",
      confirmationCode: "QLR-8822",
      guestName: "Arthur Pendelton",
      guestEmail: "arthur.p@example.com",
      guestPhone: "+1 (212) 555-0155",
      date: daysAheadDate(1),
      time: "20:00",
      guests: 2,
      tableId: "t-1",
      tableName: "Bamboo Window Two-Top",
      zone: "Courtyard",
      specialRequests: "Oolong tea pairing requested.",
      status: "confirmed",
      createdAt: daysAgoIso(1, 16, 30)
    },
    {
      id: "res-seed-3",
      confirmationCode: "QLR-8823",
      guestName: "Mei-Ling Zhou",
      guestEmail: "meiling.z@example.com",
      guestPhone: "+1 (212) 555-0188",
      date: daysAheadDate(2),
      time: "18:30",
      guests: 8,
      tableId: "t-8",
      tableName: "The Jade Salon (Private)",
      zone: "Private Suite",
      occasion: "Private Dinner",
      specialRequests: "Pre-order 2 whole Orchard-Wood Peking Ducks.",
      status: "pending",
      createdAt: daysAgoIso(0, 10, 15)
    }
  ];
  const initialCms = createDefaultCmsConfig();
  const initialMenu = INITIAL_MENU.map((item) => ({
    ...item,
    costPrice: item.costPrice ?? estimateDishCost(item)
  }));
  return {
    adminCredentialHash: null,
    adminStaff: [],
    categories: INITIAL_CATEGORIES,
    menu: initialMenu,
    users: [],
    orders: sampleOrders,
    tables: INITIAL_TABLES,
    reservations: sampleReservations,
    coupons: INITIAL_COUPONS,
    settings: INITIAL_SETTINGS,
    systemConfig: createDefaultSystemConfig(),
    messages: [],
    ingredients: createSeedIngredients(),
    suppliers: createSeedSuppliers(),
    purchases: createSeedPurchases(),
    reviews: createSeedReviews(),
    expenses: createSeedExpenses(),
    refunds: createSeedRefunds(),
    campaigns: createSeedCampaigns(),
    newsletter: createSeedNewsletter(),
    loyaltyMembers: createSeedLoyalty(),
    mediaLibrary: createSeedMediaLibrary(),
    notifications: createSeedNotifications(),
    auditLogs: createSeedAuditLogs(),
    cmsDraft: structuredClone(initialCms),
    cmsPublished: structuredClone(initialCms),
    cmsVersions: [
      {
        id: "ver-1",
        version: 1,
        label: "Initial Courtyard Launch",
        author: "System Bootstrap",
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        snapshot: structuredClone(initialCms)
      }
    ]
  };
}
function hydrateStore(parsed) {
  let dirty = false;
  const seed = createSeedStore();
  const ensure = (key, fallback) => {
    const val = parsed[key];
    if (val === void 0 || val === null) {
      dirty = true;
      return fallback;
    }
    return val;
  };
  const menu = ensure("menu", seed.menu).map((item) => {
    if (typeof item.costPrice !== "number") {
      dirty = true;
      return { ...item, costPrice: estimateDishCost(item) };
    }
    return item;
  });
  const cmsPublished = ensure("cmsPublished", seed.cmsPublished);
  const cmsDraft = ensure("cmsDraft", structuredClone(cmsPublished));
  const hydrated = {
    adminCredentialHash: parsed.adminCredentialHash ?? null,
    adminStaff: ensure("adminStaff", []),
    categories: ensure("categories", seed.categories),
    menu,
    users: ensure("users", []),
    orders: ensure("orders", seed.orders),
    tables: ensure("tables", seed.tables),
    reservations: ensure("reservations", seed.reservations),
    coupons: ensure("coupons", seed.coupons),
    settings: ensure("settings", seed.settings),
    systemConfig: ensure("systemConfig", seed.systemConfig),
    messages: ensure("messages", []),
    ingredients: ensure("ingredients", seed.ingredients),
    suppliers: ensure("suppliers", seed.suppliers),
    purchases: ensure("purchases", seed.purchases),
    reviews: ensure("reviews", seed.reviews),
    expenses: ensure("expenses", seed.expenses),
    refunds: ensure("refunds", seed.refunds),
    campaigns: ensure("campaigns", seed.campaigns),
    newsletter: ensure("newsletter", seed.newsletter),
    loyaltyMembers: ensure("loyaltyMembers", seed.loyaltyMembers),
    mediaLibrary: ensure("mediaLibrary", seed.mediaLibrary),
    notifications: ensure("notifications", seed.notifications),
    auditLogs: ensure("auditLogs", seed.auditLogs),
    cmsDraft,
    cmsPublished,
    cmsVersions: ensure("cmsVersions", seed.cmsVersions)
  };
  if (dirty) {
    saveStore(hydrated);
  }
  return hydrated;
}
var cachedStore = null;
function loadStore() {
  if (cachedStore) return cachedStore;
  try {
    const sourcePath = fs.existsSync(STORE_PATH) ? STORE_PATH : IS_VERCEL && fs.existsSync(SEED_STORE_PATH) ? SEED_STORE_PATH : null;
    if (sourcePath) {
      const raw = fs.readFileSync(sourcePath, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.menu) && parsed.settings) {
        cachedStore = hydrateStore(parsed);
        if (sourcePath !== STORE_PATH) saveStore(cachedStore);
        return cachedStore;
      }
    }
  } catch (err) {
    console.error("Failed to read store.json, initializing fresh store:", err);
  }
  cachedStore = createSeedStore();
  saveStore(cachedStore);
  return cachedStore;
}
function saveStore(store) {
  cachedStore = store;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.${crypto2.randomBytes(6).toString("hex")}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), "utf8");
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error("Failed to persist store.json:", err);
  }
}
function toPublicStaff(s) {
  return {
    id: s.id,
    name: s.name,
    email: s.email,
    role: s.role,
    permissions: s.permissions,
    active: s.active,
    lastLoginAt: s.lastLoginAt ?? null,
    createdAt: s.createdAt
  };
}
function recordAudit(store, entry) {
  const log = {
    id: `aud-${crypto2.randomUUID().slice(0, 8)}`,
    ...entry,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  store.auditLogs.unshift(log);
  if (store.auditLogs.length > 500) {
    store.auditLogs = store.auditLogs.slice(0, 500);
  }
  broadcastAdminEvent("audit", log);
}
function pushNotification(store, note) {
  const item = {
    id: `ntf-${crypto2.randomUUID().slice(0, 8)}`,
    ...note,
    read: false,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  store.notifications.unshift(item);
  if (store.notifications.length > 200) {
    store.notifications = store.notifications.slice(0, 200);
  }
  broadcastAdminEvent("notification", item);
}
function syncIngredientAvailability(store, ingredientId) {
  const ing = store.ingredients.find((i) => i.id === ingredientId);
  if (!ing) return [];
  const disabledDishes = [];
  if (ing.stockQty <= 0 && ing.autoDisableDish) {
    for (const dishId of ing.linkedDishIds) {
      const dish = store.menu.find((m) => m.id === dishId);
      if (dish && dish.available) {
        dish.available = false;
        disabledDishes.push(dish.name);
      }
    }
    pushNotification(store, {
      category: "inventory",
      severity: "critical",
      title: `Out of Stock: ${ing.name}`,
      message: disabledDishes.length > 0 ? `Stock reached 0. Automatically paused: ${disabledDishes.join(", ")}.` : "Stock reached 0. Immediate restock needed.",
      entityRoute: "inventory"
    });
  } else if (ing.stockQty <= ing.reorderLevel) {
    pushNotification(store, {
      category: "inventory",
      severity: "warning",
      title: `Low Stock: ${ing.name}`,
      message: `${ing.stockQty} ${ing.unit} remaining (reorder at ${ing.reorderLevel} ${ing.unit}).`,
      entityRoute: "inventory"
    });
  }
  return disabledDishes;
}

// server/adminRoutes.ts
import crypto3 from "node:crypto";
import fs2 from "node:fs";
import path2 from "node:path";
import { z } from "zod";
function actorOf(req) {
  return {
    actorId: req.auth?.sub || "admin-root",
    actorName: req.auth?.name || "Restaurant Director",
    actorRole: req.auth?.adminRole || "super_admin"
  };
}
function getDateWindow(range, customStart, customEnd) {
  const now = /* @__PURE__ */ new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  switch (range) {
    case "today":
      break;
    case "yesterday":
      start.setDate(start.getDate() - 1);
      end.setDate(end.getDate() - 1);
      break;
    case "7d":
      start.setDate(start.getDate() - 6);
      break;
    case "30d":
      start.setDate(start.getDate() - 29);
      break;
    case "90d":
      start.setDate(start.getDate() - 89);
      break;
    case "year":
      start.setMonth(0, 1);
      break;
    case "custom": {
      if (customStart && /^\d{4}-\d{2}-\d{2}$/.test(customStart)) {
        const s = /* @__PURE__ */ new Date(`${customStart}T00:00:00`);
        if (!Number.isNaN(s.getTime())) start.setTime(s.getTime());
      } else {
        start.setDate(start.getDate() - 29);
      }
      if (customEnd && /^\d{4}-\d{2}-\d{2}$/.test(customEnd)) {
        const e = /* @__PURE__ */ new Date(`${customEnd}T23:59:59.999`);
        if (!Number.isNaN(e.getTime())) end.setTime(e.getTime());
      }
      break;
    }
    default:
      start.setDate(start.getDate() - 29);
  }
  const durationMs = Math.max(864e5, end.getTime() - start.getTime() + 1);
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - durationMs + 1);
  return { start, end, prevStart, prevEnd };
}
function calcOrderCost(order, menuMap) {
  let sum = 0;
  for (const item of order.items) {
    const unitCost = typeof item.unitCost === "number" ? item.unitCost : menuMap.get(item.menuItemId) ?? item.unitPrice * 0.31;
    sum += unitCost * item.quantity;
  }
  return Number(sum.toFixed(2));
}
function sendCsv(res, filename, headers, rows) {
  const esc = (v) => {
    const s = v === null || v === void 0 ? "" : String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const body = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send(body);
}
function registerAdminRoutes(app2, uploadsDir) {
  app2.get("/api/admin/stream", requireAdmin, (_req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();
    res.write(`event: connected
data: ${JSON.stringify({ ok: true, at: (/* @__PURE__ */ new Date()).toISOString() })}

`);
    addEventClient(res);
    const keepAlive = setInterval(() => {
      try {
        res.write(": ping\n\n");
      } catch {
        clearInterval(keepAlive);
      }
    }, 25e3);
    res.on("close", () => clearInterval(keepAlive));
  });
  app2.get("/api/admin/me", requireAdmin, (req, res) => {
    res.json({
      user: {
        id: req.auth.sub,
        name: req.auth.name || "Restaurant Director",
        email: req.auth.email,
        adminRole: req.auth.adminRole || "super_admin",
        permissions: getEffectivePermissions(req.auth)
      },
      allPermissions: ALL_PERMISSIONS,
      roleDefaults: ROLE_DEFAULT_PERMISSIONS
    });
  });
  app2.get("/api/admin/analytics", requirePermission("analytics.view"), (req, res) => {
    const store = loadStore();
    const range = String(req.query.range || "30d");
    const customStart = typeof req.query.start === "string" ? req.query.start : void 0;
    const customEnd = typeof req.query.end === "string" ? req.query.end : void 0;
    const { start, end, prevStart, prevEnd } = getDateWindow(range, customStart, customEnd);
    const menuCostMap = new Map(store.menu.map((m) => [m.id, estimateDishCost(m)]));
    const menuCatMap = new Map(store.menu.map((m) => [m.id, m.category]));
    const catNameMap = new Map(store.categories.map((c) => [c.id, c.name]));
    const inRange = (iso, a, b) => {
      const t = new Date(iso).getTime();
      return !Number.isNaN(t) && t >= a.getTime() && t <= b.getTime();
    };
    const ordersInWindow = store.orders.filter((o) => inRange(o.createdAt, start, end));
    const prevOrders = store.orders.filter((o) => inRange(o.createdAt, prevStart, prevEnd));
    const validOrders = ordersInWindow.filter((o) => o.status !== "cancelled");
    const prevValidOrders = prevOrders.filter((o) => o.status !== "cancelled");
    const cancelledOrders = ordersInWindow.filter((o) => o.status === "cancelled");
    const grossRevenue = Number(validOrders.reduce((s, o) => s + o.subtotal, 0).toFixed(2));
    const discounts = Number(validOrders.reduce((s, o) => s + o.discount, 0).toFixed(2));
    const deliveryRevenue = Number(validOrders.reduce((s, o) => s + o.deliveryFee, 0).toFixed(2));
    const taxes = Number(validOrders.reduce((s, o) => s + o.tax, 0).toFixed(2));
    const netRevenue = Number(validOrders.reduce((s, o) => s + o.total, 0).toFixed(2));
    const prevRevenue = Number(prevValidOrders.reduce((s, o) => s + o.total, 0).toFixed(2));
    const expensesInWindow = store.expenses.filter((e) => inRange(`${e.date}T12:00:00`, start, end));
    const totalExpenses = Number(expensesInWindow.reduce((s, e) => s + e.amount, 0).toFixed(2));
    const refundsInWindow = store.refunds.filter(
      (r) => r.status !== "rejected" && inRange(r.createdAt, start, end)
    );
    const totalRefunds = Number(refundsInWindow.reduce((s, r) => s + r.amount, 0).toFixed(2));
    const cogs = Number(validOrders.reduce((s, o) => s + calcOrderCost(o, menuCostMap), 0).toFixed(2));
    const estimatedProfit = Number((grossRevenue - discounts - totalRefunds - cogs - totalExpenses).toFixed(2));
    const avgOrderValue = validOrders.length > 0 ? Number((netRevenue / validOrders.length).toFixed(2)) : 0;
    const prevAov = prevValidOrders.length > 0 ? Number((prevRevenue / prevValidOrders.length).toFixed(2)) : 0;
    const dayMap = /* @__PURE__ */ new Map();
    const daySpan = Math.min(90, Math.max(1, Math.round((end.getTime() - start.getTime()) / 864e5) + 1));
    for (let i = daySpan - 1; i >= 0; i--) {
      const d = new Date(end);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dayMap.set(key, { date: key.slice(5), revenue: 0, expenses: 0, cogs: 0, profit: 0, orders: 0, cancelled: 0 });
    }
    for (const o of ordersInWindow) {
      const key = o.createdAt.slice(0, 10);
      const bucket = dayMap.get(key);
      if (!bucket) continue;
      if (o.status === "cancelled") {
        bucket.cancelled += 1;
      } else {
        bucket.revenue = Number((bucket.revenue + o.total).toFixed(2));
        bucket.cogs = Number((bucket.cogs + calcOrderCost(o, menuCostMap)).toFixed(2));
        bucket.orders += 1;
      }
    }
    for (const e of expensesInWindow) {
      const bucket = dayMap.get(e.date);
      if (bucket) {
        bucket.expenses = Number((bucket.expenses + e.amount).toFixed(2));
      }
    }
    const timelineSeries = Array.from(dayMap.values()).map((b) => ({
      ...b,
      profit: Number((b.revenue - b.cogs - b.expenses).toFixed(2))
    }));
    const payMap = /* @__PURE__ */ new Map();
    for (const o of validOrders) {
      const label = o.paymentMethod === "apple_pay" ? "Apple Pay" : o.paymentMethod === "cash_on_pickup" ? "Cash on Pickup" : "Card";
      const cur = payMap.get(label) || { method: label, revenue: 0, count: 0 };
      cur.revenue = Number((cur.revenue + o.total).toFixed(2));
      cur.count += 1;
      payMap.set(label, cur);
    }
    const catMap = /* @__PURE__ */ new Map();
    const dishMap = /* @__PURE__ */ new Map();
    const comboMap = /* @__PURE__ */ new Map();
    for (const o of validOrders) {
      const names = [...new Set(o.items.map((i) => i.name))].sort();
      for (let i = 0; i < names.length; i++) {
        for (let j = i + 1; j < names.length; j++) {
          const key = `${names[i]} + ${names[j]}`;
          comboMap.set(key, (comboMap.get(key) || 0) + 1);
        }
      }
      for (const item of o.items) {
        const catId = menuCatMap.get(item.menuItemId) || "other";
        const catName = catNameMap.get(catId) || "Other";
        const itemRev = Number((item.unitPrice * item.quantity).toFixed(2));
        const unitCost = typeof item.unitCost === "number" ? item.unitCost : menuCostMap.get(item.menuItemId) ?? item.unitPrice * 0.31;
        const itemCost = Number((unitCost * item.quantity).toFixed(2));
        const cRec = catMap.get(catName) || { category: catName, revenue: 0, quantity: 0, cost: 0, profit: 0 };
        cRec.revenue = Number((cRec.revenue + itemRev).toFixed(2));
        cRec.quantity += item.quantity;
        cRec.cost = Number((cRec.cost + itemCost).toFixed(2));
        cRec.profit = Number((cRec.revenue - cRec.cost).toFixed(2));
        catMap.set(catName, cRec);
        const dRec = dishMap.get(item.menuItemId) || { id: item.menuItemId, name: item.name, category: catName, quantity: 0, revenue: 0, cost: 0, profit: 0, marginPct: 0 };
        dRec.quantity += item.quantity;
        dRec.revenue = Number((dRec.revenue + itemRev).toFixed(2));
        dRec.cost = Number((dRec.cost + itemCost).toFixed(2));
        dRec.profit = Number((dRec.revenue - dRec.cost).toFixed(2));
        dRec.marginPct = dRec.revenue > 0 ? Number((dRec.profit / dRec.revenue * 100).toFixed(1)) : 0;
        dishMap.set(item.menuItemId, dRec);
      }
    }
    const statusMap = /* @__PURE__ */ new Map();
    const hourBuckets = Array.from({ length: 24 }, (_, h) => ({ hour: `${String(h).padStart(2, "0")}:00`, orders: 0, revenue: 0 }));
    const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const weekdayBuckets = weekdayNames.map((day) => ({ day, orders: 0, revenue: 0 }));
    let deliveryCount = 0;
    let pickupCount = 0;
    let prepTotal = 0;
    let prepCount = 0;
    for (const o of ordersInWindow) {
      statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1);
      if (o.status !== "cancelled") {
        const dt = new Date(o.createdAt);
        const h = dt.getHours();
        const wd = dt.getDay();
        hourBuckets[h].orders += 1;
        hourBuckets[h].revenue = Number((hourBuckets[h].revenue + o.total).toFixed(2));
        weekdayBuckets[wd].orders += 1;
        weekdayBuckets[wd].revenue = Number((weekdayBuckets[wd].revenue + o.total).toFixed(2));
        if (o.type === "delivery") deliveryCount += 1;
        else pickupCount += 1;
      }
      if (o.prepStartedAt && o.readyAt) {
        const mins = (new Date(o.readyAt).getTime() - new Date(o.prepStartedAt).getTime()) / 6e4;
        if (mins > 0 && mins < 180) {
          prepTotal += mins;
          prepCount += 1;
        }
      }
    }
    const custLifetime = /* @__PURE__ */ new Map();
    for (const o of store.orders.filter((x) => x.status !== "cancelled")) {
      const k = o.customerEmail.toLowerCase();
      const cur = custLifetime.get(k) || { email: k, name: o.customerName, orders: 0, spent: 0, firstAt: o.createdAt, lastAt: o.createdAt };
      cur.orders += 1;
      cur.spent = Number((cur.spent + o.total).toFixed(2));
      if (o.createdAt < cur.firstAt) cur.firstAt = o.createdAt;
      if (o.createdAt > cur.lastAt) cur.lastAt = o.createdAt;
      custLifetime.set(k, cur);
    }
    const totalCustomers = (/* @__PURE__ */ new Set([...store.users.map((u) => u.email.toLowerCase()), ...custLifetime.keys()])).size;
    const returningCustomers = Array.from(custLifetime.values()).filter((c) => c.orders > 1).length;
    const newCustomers = Math.max(0, totalCustomers - returningCustomers);
    const topCustomers = Array.from(custLifetime.values()).sort((a, b) => b.spent - a.spent).slice(0, 8);
    const avgSpending = custLifetime.size > 0 ? Number((Array.from(custLifetime.values()).reduce((s, c) => s + c.spent, 0) / custLifetime.size).toFixed(2)) : 0;
    const expCatMap = /* @__PURE__ */ new Map();
    for (const e of expensesInWindow) {
      expCatMap.set(e.category, Number(((expCatMap.get(e.category) || 0) + e.amount).toFixed(2)));
    }
    const resInWindow = store.reservations.filter((r) => inRange(`${r.date}T12:00:00`, start, end));
    const totalSeats = store.tables.reduce((s, t) => s + t.capacity, 0);
    const bookedSeats = resInWindow.filter((r) => r.status !== "cancelled").reduce((s, r) => s + r.guests, 0);
    const utilizationPct = totalSeats > 0 ? Math.min(100, Number((bookedSeats / Math.max(1, totalSeats * Math.min(daySpan, 7)) * 100).toFixed(1))) : 0;
    const dishPerf = Array.from(dishMap.values()).sort((a, b) => b.revenue - a.revenue);
    const leastSellers = [...store.menu].map((m) => dishMap.get(m.id) || { id: m.id, name: m.name, category: catNameMap.get(m.category) || m.category, quantity: 0, revenue: 0, cost: 0, profit: 0, marginPct: 0 }).sort((a, b) => a.quantity - b.quantity).slice(0, 8);
    res.json({
      range,
      window: { start: start.toISOString(), end: end.toISOString() },
      kpis: {
        grossRevenue,
        netRevenue,
        prevRevenue,
        revenueDeltaPct: prevRevenue > 0 ? Number(((netRevenue - prevRevenue) / prevRevenue * 100).toFixed(1)) : 0,
        totalExpenses,
        cogs,
        discounts,
        taxes,
        deliveryRevenue,
        totalRefunds,
        estimatedProfit,
        orderCount: ordersInWindow.length,
        validOrderCount: validOrders.length,
        cancelledCount: cancelledOrders.length,
        cancellationRate: ordersInWindow.length > 0 ? Number((cancelledOrders.length / ordersInWindow.length * 100).toFixed(1)) : 0,
        avgOrderValue,
        prevAov,
        totalCustomers,
        newCustomers,
        returningCustomers,
        retentionRate: totalCustomers > 0 ? Number((returningCustomers / totalCustomers * 100).toFixed(1)) : 0,
        avgSpending,
        avgPrepMins: prepCount > 0 ? Number((prepTotal / prepCount).toFixed(1)) : store.systemConfig.delivery.avgPrepMins,
        avgDeliveryMins: store.systemConfig.delivery.avgDeliveryMins,
        reservationCount: resInWindow.length,
        tableUtilizationPct: utilizationPct
      },
      timelineSeries,
      paymentBreakdown: Array.from(payMap.values()),
      categoryPerformance: Array.from(catMap.values()).sort((a, b) => b.revenue - a.revenue),
      bestSellers: dishPerf.slice(0, 10),
      leastSellers,
      popularCombos: Array.from(comboMap.entries()).map(([pair, count]) => ({ pair, count })).sort((a, b) => b.count - a.count).slice(0, 6),
      statusDistribution: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
      peakHours: hourBuckets.filter((h) => h.orders > 0 || Number(h.hour.slice(0, 2)) >= 11 && Number(h.hour.slice(0, 2)) <= 22),
      weekdayDistribution: weekdayBuckets,
      fulfillmentSplit: [
        { type: "Delivery", count: deliveryCount },
        { type: "Pickup", count: pickupCount }
      ],
      topCustomers,
      expenseBreakdown: Array.from(expCatMap.entries()).map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount)
    });
  });
  app2.get("/api/admin/reports/export", requirePermission("reports.export"), (req, res) => {
    const store = loadStore();
    const type = String(req.query.type || "orders");
    if (type === "orders") {
      sendCsv(
        res,
        "qinglin-orders.csv",
        ["Order #", "Date", "Customer", "Email", "Type", "Payment", "Status", "Subtotal", "Discount", "Tax", "Delivery Fee", "Total"],
        store.orders.map((o) => [o.orderNumber, o.createdAt, o.customerName, o.customerEmail, o.type, o.paymentMethod, o.status, o.subtotal, o.discount, o.tax, o.deliveryFee, o.total])
      );
      return;
    }
    if (type === "menu") {
      sendCsv(
        res,
        "qinglin-menu.csv",
        ["ID", "Name", "Chinese", "Category", "Price", "Cost", "Discount Price", "Available", "Featured", "Seasonal"],
        store.menu.map((m) => [m.id, m.name, m.chineseName, m.category, m.price, m.costPrice ?? "", m.discountPrice ?? "", m.available ? "Yes" : "No", m.featured ? "Yes" : "No", m.seasonal ? "Yes" : "No"])
      );
      return;
    }
    if (type === "expenses") {
      sendCsv(
        res,
        "qinglin-expenses.csv",
        ["Date", "Category", "Vendor", "Description", "Payment Method", "Amount"],
        store.expenses.map((e) => [e.date, e.category, e.vendor, e.description, e.paymentMethod, e.amount])
      );
      return;
    }
    if (type === "inventory") {
      sendCsv(
        res,
        "qinglin-inventory.csv",
        ["SKU", "Ingredient", "Category", "Stock Qty", "Unit", "Reorder Level", "Unit Cost", "Supplier", "Auto Disable Dish"],
        store.ingredients.map((i) => [i.sku, i.name, i.category, i.stockQty, i.unit, i.reorderLevel, i.unitCost, i.supplierName, i.autoDisableDish ? "Yes" : "No"])
      );
      return;
    }
    if (type === "customers") {
      const custs = /* @__PURE__ */ new Map();
      for (const o of store.orders.filter((x) => x.status !== "cancelled")) {
        const k = o.customerEmail.toLowerCase();
        const c = custs.get(k) || { name: o.customerName, email: k, orders: 0, spent: 0 };
        c.orders += 1;
        c.spent = Number((c.spent + o.total).toFixed(2));
        custs.set(k, c);
      }
      sendCsv(
        res,
        "qinglin-customers.csv",
        ["Name", "Email", "Completed Orders", "Total Spent"],
        Array.from(custs.values()).map((c) => [c.name, c.email, c.orders, c.spent])
      );
      return;
    }
    res.status(400).json({ error: "Unknown export type." });
  });
  app2.put("/api/admin/dashboard-layout", requirePermission("dashboard.view"), (req, res) => {
    const schema = z.object({
      layout: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          type: z.string(),
          visible: z.boolean(),
          order: z.number(),
          size: z.enum(["sm", "md", "lg"])
        })
      )
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid widget layout." });
      return;
    }
    const store = loadStore();
    store.cmsDraft.dashboardLayout = parsed.data.layout;
    store.cmsPublished.dashboardLayout = parsed.data.layout;
    recordAudit(store, { ...actorOf(req), action: "UPDATE_DASHBOARD_LAYOUT", entity: "dashboard", details: `Updated ${parsed.data.layout.length} dashboard widgets.` });
    saveStore(store);
    res.json({ layout: store.cmsPublished.dashboardLayout });
  });
  app2.get("/api/admin/notifications", requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({
      notifications: store.notifications,
      unreadCount: store.notifications.filter((n) => !n.read).length
    });
  });
  app2.post("/api/admin/notifications/read-all", requireAdmin, (_req, res) => {
    const store = loadStore();
    for (const n of store.notifications) n.read = true;
    saveStore(store);
    res.json({ ok: true });
  });
  app2.patch("/api/admin/notifications/:id/read", requireAdmin, (req, res) => {
    const store = loadStore();
    const item = store.notifications.find((n) => n.id === req.params.id);
    if (item) item.read = true;
    saveStore(store);
    res.json({ ok: true });
  });
  app2.get("/api/admin/audit-logs", requirePermission("audit.view"), (req, res) => {
    const store = loadStore();
    const q = String(req.query.q || "").toLowerCase();
    const logs = q ? store.auditLogs.filter((l) => `${l.actorName} ${l.action} ${l.entity} ${l.details}`.toLowerCase().includes(q)) : store.auditLogs;
    res.json({ logs: logs.slice(0, 200) });
  });
  app2.patch("/api/admin/orders/:id/meta", requirePermission("orders.manage"), (req, res) => {
    const parsed = z.object({
      priority: z.enum(["normal", "high", "rush"]).optional(),
      assignedDriver: z.string().trim().max(80).optional(),
      notes: z.string().trim().max(300).optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid order update." });
      return;
    }
    const store = loadStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: "Order not found." });
      return;
    }
    Object.assign(order, parsed.data);
    order.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    recordAudit(store, { ...actorOf(req), action: "UPDATE_ORDER_META", entity: "order", entityId: order.id, details: `Updated ${order.orderNumber} dispatch details.` });
    saveStore(store);
    broadcastAdminEvent("order_updated", order);
    res.json({ order });
  });
  app2.get("/api/admin/categories", requirePermission("menu.view"), (_req, res) => {
    const store = loadStore();
    res.json({ categories: store.categories });
  });
  const categorySchema = z.object({
    id: z.string().trim().min(2).max(50).optional(),
    name: z.string().trim().min(2).max(60),
    chineseName: z.string().trim().max(24).default(""),
    description: z.string().trim().max(240).default(""),
    image: z.string().trim().max(400).optional(),
    visible: z.boolean().default(true),
    sortOrder: z.number().int().optional()
  });
  app2.post("/api/admin/categories", requirePermission("menu.manage"), (req, res) => {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid category fields." });
      return;
    }
    const store = loadStore();
    const slug = parsed.data.id || parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (store.categories.some((c) => c.id === slug)) {
      res.status(409).json({ error: "Category slug already exists." });
      return;
    }
    const cat = { ...parsed.data, id: slug, sortOrder: parsed.data.sortOrder ?? store.categories.length };
    store.categories.push(cat);
    recordAudit(store, { ...actorOf(req), action: "CREATE_CATEGORY", entity: "category", entityId: slug, details: `Added category "${cat.name}".` });
    saveStore(store);
    res.status(201).json({ category: cat });
  });
  app2.put("/api/admin/categories/:id", requirePermission("menu.manage"), (req, res) => {
    const parsed = categorySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid category update." });
      return;
    }
    const store = loadStore();
    const idx = store.categories.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Category not found." });
      return;
    }
    store.categories[idx] = { ...store.categories[idx], ...parsed.data };
    recordAudit(store, { ...actorOf(req), action: "UPDATE_CATEGORY", entity: "category", entityId: req.params.id, details: `Updated category "${store.categories[idx].name}".` });
    saveStore(store);
    res.json({ category: store.categories[idx] });
  });
  app2.delete("/api/admin/categories/:id", requirePermission("menu.manage"), (req, res) => {
    const store = loadStore();
    store.categories = store.categories.filter((c) => c.id !== req.params.id);
    recordAudit(store, { ...actorOf(req), action: "DELETE_CATEGORY", entity: "category", entityId: req.params.id, details: `Removed category ${req.params.id}.` });
    saveStore(store);
    res.json({ deleted: true });
  });
  app2.get("/api/admin/inventory", requirePermission("inventory.manage"), (_req, res) => {
    const store = loadStore();
    res.json({ ingredients: store.ingredients, suppliers: store.suppliers, purchases: store.purchases });
  });
  const ingredientSchema = z.object({
    name: z.string().trim().min(2).max(80),
    sku: z.string().trim().min(2).max(30),
    category: z.string().trim().min(2).max(40),
    unit: z.string().trim().min(1).max(20),
    stockQty: z.number().min(0),
    reorderLevel: z.number().min(0),
    unitCost: z.number().min(0),
    supplierName: z.string().trim().min(2).max(80),
    supplierId: z.string().optional(),
    linkedDishIds: z.array(z.string()).default([]),
    autoDisableDish: z.boolean().default(true)
  });
  app2.post("/api/admin/inventory/ingredients", requirePermission("inventory.manage"), (req, res) => {
    const parsed = ingredientSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid ingredient details." });
      return;
    }
    const store = loadStore();
    const ing = { id: `ing-${crypto3.randomUUID().slice(0, 8)}`, ...parsed.data, lastRestockedAt: (/* @__PURE__ */ new Date()).toISOString() };
    store.ingredients.unshift(ing);
    const disabled = syncIngredientAvailability(store, ing.id);
    recordAudit(store, { ...actorOf(req), action: "CREATE_INGREDIENT", entity: "ingredient", entityId: ing.id, details: `Created ingredient "${ing.name}".` });
    saveStore(store);
    res.status(201).json({ ingredient: ing, disabledDishes: disabled });
  });
  app2.patch("/api/admin/inventory/ingredients/:id", requirePermission("inventory.manage"), (req, res) => {
    const parsed = ingredientSchema.partial().extend({ adjustDelta: z.number().optional() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid ingredient update." });
      return;
    }
    const store = loadStore();
    const ing = store.ingredients.find((i) => i.id === req.params.id);
    if (!ing) {
      res.status(404).json({ error: "Ingredient not found." });
      return;
    }
    const { adjustDelta, ...rest } = parsed.data;
    Object.assign(ing, rest);
    if (typeof adjustDelta === "number") {
      ing.stockQty = Number(Math.max(0, ing.stockQty + adjustDelta).toFixed(2));
      if (adjustDelta > 0) ing.lastRestockedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
    const disabledDishes = syncIngredientAvailability(store, ing.id);
    if (ing.stockQty > 0 && ing.autoDisableDish) {
    }
    recordAudit(store, { ...actorOf(req), action: "ADJUST_STOCK", entity: "ingredient", entityId: ing.id, details: `${ing.name} stock set to ${ing.stockQty} ${ing.unit}.` });
    saveStore(store);
    res.json({ ingredient: ing, disabledDishes });
  });
  app2.post("/api/admin/inventory/suppliers", requirePermission("inventory.manage"), (req, res) => {
    const parsed = z.object({
      name: z.string().trim().min(2).max(80),
      contactName: z.string().trim().min(2).max(80),
      email: z.string().trim().email(),
      phone: z.string().trim().min(5).max(30),
      category: z.string().trim().min(2).max(50),
      leadTimeDays: z.number().int().min(1).max(90),
      rating: z.number().min(1).max(5).default(4.8)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid supplier details." });
      return;
    }
    const store = loadStore();
    const sup = { id: `sup-${crypto3.randomUUID().slice(0, 8)}`, ...parsed.data };
    store.suppliers.unshift(sup);
    recordAudit(store, { ...actorOf(req), action: "CREATE_SUPPLIER", entity: "supplier", entityId: sup.id, details: `Added supplier "${sup.name}".` });
    saveStore(store);
    res.status(201).json({ supplier: sup });
  });
  app2.post("/api/admin/inventory/purchases", requirePermission("inventory.manage"), (req, res) => {
    const parsed = z.object({
      supplierId: z.string().min(1),
      ingredientId: z.string().min(1),
      quantity: z.number().positive(),
      totalCost: z.number().nonnegative(),
      notes: z.string().max(240).optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid purchase record." });
      return;
    }
    const store = loadStore();
    const sup = store.suppliers.find((s) => s.id === parsed.data.supplierId);
    const ing = store.ingredients.find((i) => i.id === parsed.data.ingredientId);
    if (!sup || !ing) {
      res.status(404).json({ error: "Supplier or ingredient not found." });
      return;
    }
    const purchase = {
      id: `pur-${crypto3.randomUUID().slice(0, 8)}`,
      supplierId: sup.id,
      supplierName: sup.name,
      ingredientId: ing.id,
      ingredientName: ing.name,
      quantity: parsed.data.quantity,
      unit: ing.unit,
      totalCost: parsed.data.totalCost,
      purchasedAt: (/* @__PURE__ */ new Date()).toISOString(),
      notes: parsed.data.notes
    };
    store.purchases.unshift(purchase);
    ing.stockQty = Number((ing.stockQty + parsed.data.quantity).toFixed(2));
    ing.lastRestockedAt = purchase.purchasedAt;
    store.expenses.unshift({
      id: `exp-${crypto3.randomUUID().slice(0, 8)}`,
      category: "ingredients",
      vendor: sup.name,
      description: `Restocked ${parsed.data.quantity} ${ing.unit} ${ing.name}`,
      amount: parsed.data.totalCost,
      date: purchase.purchasedAt.slice(0, 10),
      paymentMethod: "bank",
      createdAt: purchase.purchasedAt
    });
    recordAudit(store, { ...actorOf(req), action: "RECORD_PURCHASE", entity: "purchase", entityId: purchase.id, details: `Purchased ${purchase.quantity} ${purchase.unit} ${ing.name} ($${purchase.totalCost}).` });
    saveStore(store);
    res.status(201).json({ purchase, ingredient: ing });
  });
  app2.post("/api/admin/tables", requirePermission("tables.manage"), (req, res) => {
    const parsed = z.object({
      code: z.string().trim().min(1).max(10),
      name: z.string().trim().min(2).max(60),
      zone: z.enum(["Courtyard", "Main Hall", "Tea Room", "Private Suite"]),
      capacity: z.number().int().min(1).max(20)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid table data." });
      return;
    }
    const store = loadStore();
    const table = { id: `t-${crypto3.randomUUID().slice(0, 6)}`, ...parsed.data, available: true, occupancyStatus: "open" };
    store.tables.push(table);
    recordAudit(store, { ...actorOf(req), action: "CREATE_TABLE", entity: "table", entityId: table.id, details: `Added table ${table.code} (${table.name}).` });
    saveStore(store);
    res.status(201).json({ table });
  });
  app2.patch("/api/admin/tables/:id/status", requirePermission("tables.manage"), (req, res) => {
    const parsed = z.object({
      available: z.boolean().optional(),
      occupancyStatus: z.enum(["open", "reserved", "occupied", "cleaning"]).optional(),
      currentGuest: z.string().max(80).optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid table status." });
      return;
    }
    const store = loadStore();
    const table = store.tables.find((t) => t.id === req.params.id);
    if (!table) {
      res.status(404).json({ error: "Table not found." });
      return;
    }
    Object.assign(table, parsed.data);
    saveStore(store);
    res.json({ table });
  });
  app2.get("/api/admin/reviews", requirePermission("reviews.manage"), (_req, res) => {
    const store = loadStore();
    res.json({ reviews: store.reviews, messages: store.messages });
  });
  app2.patch("/api/admin/reviews/:id", requirePermission("reviews.manage"), (req, res) => {
    const parsed = z.object({
      status: z.enum(["published", "pending", "hidden"]).optional(),
      reply: z.string().max(500).optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid review update." });
      return;
    }
    const store = loadStore();
    const rev = store.reviews.find((r) => r.id === req.params.id);
    if (!rev) {
      res.status(404).json({ error: "Review not found." });
      return;
    }
    Object.assign(rev, parsed.data);
    recordAudit(store, { ...actorOf(req), action: "MODERATE_REVIEW", entity: "review", entityId: rev.id, details: `Updated review by ${rev.customerName} (${rev.status}).` });
    saveStore(store);
    res.json({ review: rev });
  });
  app2.delete("/api/admin/reviews/:id", requirePermission("reviews.manage"), (req, res) => {
    const store = loadStore();
    store.reviews = store.reviews.filter((r) => r.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });
  app2.get("/api/admin/marketing", requirePermission("marketing.manage"), (_req, res) => {
    const store = loadStore();
    res.json({
      campaigns: store.campaigns,
      coupons: store.coupons,
      newsletter: store.newsletter,
      loyaltyMembers: store.loyaltyMembers,
      loyaltyConfig: store.systemConfig.loyalty
    });
  });
  const campaignSchema = z.object({
    name: z.string().trim().min(2).max(90),
    channel: z.enum(["banner", "email", "popup", "social", "loyalty"]),
    status: z.enum(["draft", "active", "scheduled", "paused", "ended"]).default("draft"),
    headline: z.string().trim().min(3).max(200),
    couponCode: z.string().trim().max(32).optional(),
    targetSegment: z.enum(["all", "vip", "returning", "new"]).default("all"),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    budget: z.number().min(0).default(0)
  });
  app2.post("/api/admin/campaigns", requirePermission("marketing.manage"), (req, res) => {
    const parsed = campaignSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid campaign details." });
      return;
    }
    const store = loadStore();
    const cmp = { id: `cmp-${crypto3.randomUUID().slice(0, 8)}`, ...parsed.data, impressions: 0, clicks: 0, conversions: 0, createdAt: (/* @__PURE__ */ new Date()).toISOString() };
    store.campaigns.unshift(cmp);
    recordAudit(store, { ...actorOf(req), action: "CREATE_CAMPAIGN", entity: "campaign", entityId: cmp.id, details: `Created campaign "${cmp.name}".` });
    saveStore(store);
    res.status(201).json({ campaign: cmp });
  });
  app2.patch("/api/admin/campaigns/:id", requirePermission("marketing.manage"), (req, res) => {
    const parsed = campaignSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid campaign update." });
      return;
    }
    const store = loadStore();
    const cmp = store.campaigns.find((c) => c.id === req.params.id);
    if (!cmp) {
      res.status(404).json({ error: "Campaign not found." });
      return;
    }
    Object.assign(cmp, parsed.data);
    saveStore(store);
    res.json({ campaign: cmp });
  });
  app2.delete("/api/admin/campaigns/:id", requirePermission("marketing.manage"), (req, res) => {
    const store = loadStore();
    store.campaigns = store.campaigns.filter((c) => c.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });
  app2.post("/api/admin/loyalty/:id/adjust", requirePermission("marketing.manage"), (req, res) => {
    const parsed = z.object({ delta: z.number().int().min(-5e4).max(5e4) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid points adjustment." });
      return;
    }
    const store = loadStore();
    const member = store.loyaltyMembers.find((m) => m.id === req.params.id);
    if (!member) {
      res.status(404).json({ error: "Loyalty member not found." });
      return;
    }
    member.points = Math.max(0, member.points + parsed.data.delta);
    const lc = store.systemConfig.loyalty;
    member.tier = member.points >= lc.platinumThreshold ? "Imperial" : member.points >= lc.goldThreshold ? "Obsidian" : member.points >= lc.silverThreshold ? "Celadon" : "Jade";
    member.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    recordAudit(store, { ...actorOf(req), action: "ADJUST_LOYALTY", entity: "loyalty", entityId: member.id, details: `Adjusted ${member.name} by ${parsed.data.delta} pts.` });
    saveStore(store);
    res.json({ member });
  });
  app2.delete("/api/admin/newsletter/:id", requirePermission("marketing.manage"), (req, res) => {
    const store = loadStore();
    store.newsletter = store.newsletter.filter((n) => n.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });
  app2.get("/api/admin/finance", requirePermission("finance.view"), (_req, res) => {
    const store = loadStore();
    const menuCostMap = new Map(store.menu.map((m) => [m.id, estimateDishCost(m)]));
    const validOrders = store.orders.filter((o) => o.status !== "cancelled");
    const grossSales = Number(validOrders.reduce((s, o) => s + o.subtotal, 0).toFixed(2));
    const totalDiscounts = Number(validOrders.reduce((s, o) => s + o.discount, 0).toFixed(2));
    const totalTax = Number(validOrders.reduce((s, o) => s + o.tax, 0).toFixed(2));
    const totalDeliveryFees = Number(validOrders.reduce((s, o) => s + o.deliveryFee, 0).toFixed(2));
    const totalCollected = Number(validOrders.reduce((s, o) => s + o.total, 0).toFixed(2));
    const totalExpenses = Number(store.expenses.reduce((s, e) => s + e.amount, 0).toFixed(2));
    const totalCogs = Number(validOrders.reduce((s, o) => s + calcOrderCost(o, menuCostMap), 0).toFixed(2));
    const processedRefunds = Number(store.refunds.filter((r) => r.status === "processed").reduce((s, r) => s + r.amount, 0).toFixed(2));
    res.json({
      summary: {
        grossSales,
        totalDiscounts,
        totalTax,
        totalDeliveryFees,
        totalCollected,
        totalCogs,
        totalExpenses,
        processedRefunds,
        estimatedProfit: Number((grossSales - totalDiscounts - processedRefunds - totalCogs - totalExpenses).toFixed(2)),
        taxRate: store.settings.taxRate
      },
      expenses: store.expenses,
      refunds: store.refunds,
      payments: store.orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        total: o.total,
        tax: o.tax,
        discount: o.discount,
        couponCode: o.couponCode,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        createdAt: o.createdAt
      }))
    });
  });
  app2.post("/api/admin/finance/expenses", requirePermission("finance.manage"), (req, res) => {
    const parsed = z.object({
      category: z.enum(["ingredients", "payroll", "rent", "utilities", "marketing", "equipment", "delivery", "other"]),
      vendor: z.string().trim().min(2).max(90),
      description: z.string().trim().min(2).max(200),
      amount: z.number().positive(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      paymentMethod: z.enum(["bank", "card", "cash"])
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid expense details." });
      return;
    }
    const store = loadStore();
    const exp = { id: `exp-${crypto3.randomUUID().slice(0, 8)}`, ...parsed.data, createdAt: (/* @__PURE__ */ new Date()).toISOString() };
    store.expenses.unshift(exp);
    recordAudit(store, { ...actorOf(req), action: "ADD_EXPENSE", entity: "expense", entityId: exp.id, details: `Logged ${exp.category} expense: ${exp.vendor} ($${exp.amount}).` });
    saveStore(store);
    res.status(201).json({ expense: exp });
  });
  app2.delete("/api/admin/finance/expenses/:id", requirePermission("finance.manage"), (req, res) => {
    const store = loadStore();
    store.expenses = store.expenses.filter((e) => e.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });
  app2.post("/api/admin/finance/refunds", requirePermission("finance.manage"), (req, res) => {
    const parsed = z.object({
      orderId: z.string().min(1),
      amount: z.number().positive(),
      reason: z.string().trim().min(3).max(240)
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid refund request." });
      return;
    }
    const store = loadStore();
    const order = store.orders.find((o) => o.id === parsed.data.orderId);
    if (!order) {
      res.status(404).json({ error: "Order not found." });
      return;
    }
    const refund = {
      id: `ref-${crypto3.randomUUID().slice(0, 8)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      amount: Math.min(order.total, parsed.data.amount),
      reason: parsed.data.reason,
      status: "pending",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    store.refunds.unshift(refund);
    pushNotification(store, { category: "refund", severity: "warning", title: `Refund Requested: ${order.orderNumber}`, message: `$${refund.amount.toFixed(2)} \u2014 ${refund.reason}`, entityRoute: "refunds" });
    recordAudit(store, { ...actorOf(req), action: "CREATE_REFUND", entity: "refund", entityId: refund.id, details: `Refund $${refund.amount} opened for ${order.orderNumber}.` });
    saveStore(store);
    res.status(201).json({ refund });
  });
  app2.patch("/api/admin/finance/refunds/:id", requirePermission("finance.manage"), (req, res) => {
    const parsed = z.object({ status: z.enum(["pending", "approved", "processed", "rejected"]) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid refund status." });
      return;
    }
    const store = loadStore();
    const refund = store.refunds.find((r) => r.id === req.params.id);
    if (!refund) {
      res.status(404).json({ error: "Refund not found." });
      return;
    }
    refund.status = parsed.data.status;
    if (parsed.data.status === "processed") {
      refund.processedAt = (/* @__PURE__ */ new Date()).toISOString();
      const order = store.orders.find((o) => o.id === refund.orderId);
      if (order) {
        order.refundedAmount = Number(((order.refundedAmount || 0) + refund.amount).toFixed(2));
        if (order.refundedAmount >= order.total) order.paymentStatus = "refunded";
      }
    }
    recordAudit(store, { ...actorOf(req), action: "UPDATE_REFUND", entity: "refund", entityId: refund.id, details: `Marked refund ${refund.orderNumber} as ${refund.status}.` });
    saveStore(store);
    res.json({ refund });
  });
  app2.get("/api/admin/cms", requirePermission("cms.view"), (_req, res) => {
    const store = loadStore();
    const hasUnpublishedChanges = JSON.stringify(store.cmsDraft) !== JSON.stringify(store.cmsPublished);
    res.json({
      draft: store.cmsDraft,
      published: store.cmsPublished,
      hasUnpublishedChanges,
      versions: store.cmsVersions.map((v) => ({ id: v.id, version: v.version, label: v.label, author: v.author, createdAt: v.createdAt })),
      mediaLibrary: store.mediaLibrary
    });
  });
  app2.put("/api/admin/cms/draft", requirePermission("cms.edit"), (req, res) => {
    const body = req.body;
    if (!body || typeof body !== "object") {
      res.status(400).json({ error: "Invalid CMS payload." });
      return;
    }
    const store = loadStore();
    store.cmsDraft = {
      ...store.cmsDraft,
      ...body,
      design: body.design ? {
        ...store.cmsDraft.design,
        ...body.design,
        themes: body.design.themes ? { ...store.cmsDraft.design.themes, ...body.design.themes } : store.cmsDraft.design.themes,
        components: body.design.components ? { ...store.cmsDraft.design.components, ...body.design.components } : store.cmsDraft.design.components
      } : store.cmsDraft.design,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedBy: actorOf(req).actorName
    };
    recordAudit(store, { ...actorOf(req), action: "SAVE_CMS_DRAFT", entity: "cms", details: "Saved draft changes to Website CMS." });
    saveStore(store);
    res.json({ draft: store.cmsDraft, hasUnpublishedChanges: true });
  });
  app2.post("/api/admin/cms/publish", requirePermission("cms.publish"), (req, res) => {
    const label = typeof req.body?.label === "string" && req.body.label.trim() ? req.body.label.trim().slice(0, 80) : `Publish ${(/* @__PURE__ */ new Date()).toLocaleDateString()}`;
    const store = loadStore();
    const actor = actorOf(req);
    store.cmsDraft.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    store.cmsDraft.updatedBy = actor.actorName;
    store.cmsPublished = structuredClone(store.cmsDraft);
    const nextVer = (store.cmsVersions[0]?.version || 0) + 1;
    const snap = {
      id: `ver-${nextVer}-${crypto3.randomUUID().slice(0, 4)}`,
      version: nextVer,
      label,
      author: actor.actorName,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      snapshot: structuredClone(store.cmsPublished)
    };
    store.cmsVersions.unshift(snap);
    if (store.cmsVersions.length > 30) store.cmsVersions = store.cmsVersions.slice(0, 30);
    recordAudit(store, { ...actor, action: "PUBLISH_CMS", entity: "cms", entityId: snap.id, details: `Published CMS version v${nextVer}: "${label}".` });
    pushNotification(store, { category: "system", severity: "success", title: `Site Published (v${nextVer})`, message: `${actor.actorName} published "${label}".`, entityRoute: "homepage-builder" });
    saveStore(store);
    broadcastAdminEvent("cms_published", { version: nextVer, label });
    res.json({
      published: store.cmsPublished,
      draft: store.cmsDraft,
      version: { id: snap.id, version: snap.version, label: snap.label, author: snap.author, createdAt: snap.createdAt }
    });
  });
  app2.post("/api/admin/cms/reset-theme", requirePermission("design.manage"), (req, res) => {
    const themeKey = req.body?.themeKey;
    const fresh = createDefaultCmsConfig();
    const store = loadStore();
    if (!themeKey || themeKey === "all") {
      store.cmsDraft.design = fresh.design;
    } else if (fresh.design.themes[themeKey]) {
      store.cmsDraft.design.themes[themeKey] = fresh.design.themes[themeKey];
    }
    recordAudit(store, { ...actorOf(req), action: "RESET_THEME", entity: "design", details: `Reset ${themeKey || "all"} theme tokens to default.` });
    saveStore(store);
    res.json({ draft: store.cmsDraft });
  });
  app2.post("/api/admin/cms/versions/:id/restore", requirePermission("cms.publish"), (req, res) => {
    const store = loadStore();
    const ver = store.cmsVersions.find((v) => v.id === req.params.id);
    if (!ver) {
      res.status(404).json({ error: "Version snapshot not found." });
      return;
    }
    store.cmsDraft = structuredClone(ver.snapshot);
    store.cmsDraft.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    store.cmsDraft.updatedBy = actorOf(req).actorName;
    recordAudit(store, { ...actorOf(req), action: "RESTORE_CMS_VERSION", entity: "cms", entityId: ver.id, details: `Loaded snapshot v${ver.version} ("${ver.label}") into draft.` });
    saveStore(store);
    res.json({ draft: store.cmsDraft });
  });
  app2.get("/api/admin/cms/versions/:id", requirePermission("cms.view"), (req, res) => {
    const store = loadStore();
    const ver = store.cmsVersions.find((v) => v.id === req.params.id);
    if (!ver) {
      res.status(404).json({ error: "Version not found." });
      return;
    }
    res.json({ version: ver });
  });
  app2.get("/api/admin/media", requirePermission("cms.view"), (_req, res) => {
    const store = loadStore();
    res.json({ media: store.mediaLibrary });
  });
  app2.post("/api/admin/media", requirePermission("cms.edit"), (req, res) => {
    const parsed = z.object({
      url: z.string().min(4).max(500),
      filename: z.string().min(1).max(120),
      label: z.string().min(1).max(100),
      alt: z.string().max(180).default(""),
      folder: z.enum(["hero", "dishes", "gallery", "team", "uploads"]).default("uploads"),
      mimeType: z.string().default("image/jpeg")
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid media asset data." });
      return;
    }
    const store = loadStore();
    const asset = { id: `med-${crypto3.randomUUID().slice(0, 8)}`, ...parsed.data, uploadedAt: (/* @__PURE__ */ new Date()).toISOString() };
    store.mediaLibrary.unshift(asset);
    recordAudit(store, { ...actorOf(req), action: "ADD_MEDIA", entity: "media", entityId: asset.id, details: `Added "${asset.label}" to media library.` });
    saveStore(store);
    res.status(201).json({ asset });
  });
  app2.delete("/api/admin/media/:id", requirePermission("cms.edit"), (req, res) => {
    const store = loadStore();
    const asset = store.mediaLibrary.find((m) => m.id === req.params.id);
    if (asset && asset.url.startsWith("/uploads/")) {
      const target = path2.resolve(uploadsDir, path2.basename(asset.url));
      if (target.startsWith(uploadsDir + path2.sep) && fs2.existsSync(target)) {
        try {
          fs2.unlinkSync(target);
        } catch {
        }
      }
    }
    store.mediaLibrary = store.mediaLibrary.filter((m) => m.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });
  app2.get("/api/admin/users", requirePermission("users.manage"), (_req, res) => {
    const store = loadStore();
    res.json({
      staff: store.adminStaff.map(toPublicStaff),
      allPermissions: ALL_PERMISSIONS,
      roleDefaults: ROLE_DEFAULT_PERMISSIONS
    });
  });
  const staffCreateSchema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(120),
    password: z.string().min(8).max(128),
    role: z.enum(["super_admin", "restaurant_manager", "order_manager", "kitchen_staff", "marketing_manager", "content_editor", "financial_manager"]),
    permissions: z.array(z.string()).optional(),
    active: z.boolean().default(true)
  });
  app2.post("/api/admin/users", requirePermission("users.manage"), (req, res) => {
    const parsed = staffCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Provide valid name, email, role, and 8+ char password." });
      return;
    }
    const store = loadStore();
    const email = parsed.data.email.toLowerCase();
    if (store.adminStaff.some((s) => s.email.toLowerCase() === email)) {
      res.status(409).json({ error: "A staff account with this email already exists." });
      return;
    }
    const perms = parsed.data.permissions?.filter((p) => ALL_PERMISSIONS.includes(p)) || ROLE_DEFAULT_PERMISSIONS[parsed.data.role];
    const staff = {
      id: `stf-${crypto3.randomUUID().slice(0, 8)}`,
      name: parsed.data.name,
      email,
      passwordHash: hashPassword(parsed.data.password),
      role: parsed.data.role,
      permissions: perms.length > 0 ? perms : ROLE_DEFAULT_PERMISSIONS[parsed.data.role],
      active: parsed.data.active,
      lastLoginAt: null,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    store.adminStaff.unshift(staff);
    recordAudit(store, { ...actorOf(req), action: "CREATE_STAFF", entity: "staff", entityId: staff.id, details: `Created staff account ${staff.email} (${staff.role}).` });
    saveStore(store);
    res.status(201).json({ staff: toPublicStaff(staff) });
  });
  app2.patch("/api/admin/users/:id", requirePermission("users.manage"), (req, res) => {
    const parsed = z.object({
      name: z.string().trim().min(2).max(80).optional(),
      role: z.enum(["super_admin", "restaurant_manager", "order_manager", "kitchen_staff", "marketing_manager", "content_editor", "financial_manager"]).optional(),
      permissions: z.array(z.string()).optional(),
      active: z.boolean().optional(),
      password: z.string().min(8).max(128).optional()
    }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid staff update." });
      return;
    }
    const store = loadStore();
    const staff = store.adminStaff.find((s) => s.id === req.params.id);
    if (!staff) {
      res.status(404).json({ error: "Staff member not found." });
      return;
    }
    if (parsed.data.name) staff.name = parsed.data.name;
    if (parsed.data.role) staff.role = parsed.data.role;
    if (parsed.data.permissions) {
      staff.permissions = parsed.data.permissions.filter((p) => ALL_PERMISSIONS.includes(p));
    }
    if (typeof parsed.data.active === "boolean") staff.active = parsed.data.active;
    if (parsed.data.password) staff.passwordHash = hashPassword(parsed.data.password);
    recordAudit(store, { ...actorOf(req), action: "UPDATE_STAFF", entity: "staff", entityId: staff.id, details: `Updated permissions/status for ${staff.email}.` });
    saveStore(store);
    res.json({ staff: toPublicStaff(staff) });
  });
  app2.delete("/api/admin/users/:id", requirePermission("users.manage"), (req, res) => {
    const store = loadStore();
    store.adminStaff = store.adminStaff.filter((s) => s.id !== req.params.id);
    recordAudit(store, { ...actorOf(req), action: "DELETE_STAFF", entity: "staff", entityId: req.params.id, details: `Deleted staff member ${req.params.id}.` });
    saveStore(store);
    res.json({ deleted: true });
  });
  app2.get("/api/admin/system", requirePermission("settings.manage"), (_req, res) => {
    const store = loadStore();
    res.json({
      systemConfig: store.systemConfig,
      stats: {
        menuItems: store.menu.length,
        orders: store.orders.length,
        reservations: store.reservations.length,
        customers: store.users.length,
        ingredients: store.ingredients.length,
        auditLogs: store.auditLogs.length,
        cmsVersions: store.cmsVersions.length
      }
    });
  });
  app2.put("/api/admin/system", requirePermission("settings.manage"), (req, res) => {
    const store = loadStore();
    const body = req.body || {};
    store.systemConfig = {
      ...store.systemConfig,
      ...body,
      paymentMethods: { ...store.systemConfig.paymentMethods, ...body.paymentMethods || {} },
      delivery: { ...store.systemConfig.delivery, ...body.delivery || {} },
      notifications: { ...store.systemConfig.notifications, ...body.notifications || {} },
      loyalty: { ...store.systemConfig.loyalty, ...body.loyalty || {} },
      security: { ...store.systemConfig.security, ...body.security || {} }
    };
    recordAudit(store, { ...actorOf(req), action: "UPDATE_SYSTEM_CONFIG", entity: "system", details: "Updated system operations, delivery, payment, or security configuration." });
    saveStore(store);
    res.json({ systemConfig: store.systemConfig });
  });
  app2.get("/api/admin/system/backup", requirePermission("system.backup"), (req, res) => {
    const store = loadStore();
    store.systemConfig.lastBackupAt = (/* @__PURE__ */ new Date()).toISOString();
    recordAudit(store, { ...actorOf(req), action: "EXPORT_BACKUP", entity: "system", details: "Exported sanitized JSON database backup." });
    saveStore(store);
    const sanitized = {
      ...store,
      adminCredentialHash: "[REDACTED]",
      adminStaff: store.adminStaff.map(toPublicStaff),
      users: store.users.map(({ passwordHash: _pw, ...u }) => u),
      exportedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", `attachment; filename="qinglin-backup-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json"`);
    res.send(JSON.stringify(sanitized, null, 2));
  });
}

// server.ts
var app = express();
var IS_VERCEL2 = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
var PORT = Number(process.env.PORT) || 3e3;
var UPLOADS_DIR = IS_VERCEL2 ? path3.join(os2.tmpdir(), "qinglin-uploads") : path3.resolve(process.cwd(), "uploads");
var DIST_DIR = path3.resolve(process.cwd(), "dist");
try {
  if (!fs3.existsSync(UPLOADS_DIR)) {
    fs3.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
} catch (err) {
  console.error("Could not initialize uploads directory:", err);
}
app.use(express.json({ limit: "6mb" }));
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.get("/uploads/:filename", (req, res) => {
  const filename = String(req.params.filename || "");
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    res.status(400).json({ error: "Invalid filename." });
    return;
  }
  const resolved = path3.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path3.sep) || !fs3.existsSync(resolved)) {
    res.status(404).json({ error: "Image not found." });
    return;
  }
  res.sendFile(resolved);
});
function isSafeImageUrl(url) {
  if (!url) return true;
  if (url.startsWith("/src/assets/images/") || url.startsWith("/uploads/")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
function getEnvAdminPasscode() {
  return (process.env.ADMIN_PASSCODE || "").trim();
}
app.get("/api/bootstrap", (_req, res) => {
  const store = loadStore();
  res.json({
    categories: store.categories.filter((c) => c.visible !== false),
    menu: store.menu,
    settings: store.settings,
    cms: store.cmsPublished,
    reviews: store.reviews.filter((r) => r.status === "published").slice(0, 12),
    publicConfig: {
      paymentMethods: store.systemConfig.paymentMethods,
      deliveryEnabled: store.systemConfig.delivery.enabled,
      pickupEnabled: store.systemConfig.delivery.pickupEnabled,
      avgPrepMins: store.systemConfig.delivery.avgPrepMins,
      avgDeliveryMins: store.systemConfig.delivery.avgDeliveryMins,
      loyaltyEnabled: store.systemConfig.loyalty.enabled
    },
    tables: store.tables.map((t) => ({ id: t.id, code: t.code, name: t.name, zone: t.zone, capacity: t.capacity, available: t.available }))
  });
});
app.get("/api/menu", (_req, res) => {
  const store = loadStore();
  res.json({ categories: store.categories, menu: store.menu });
});
app.get("/api/settings", (_req, res) => {
  const store = loadStore();
  res.json(store.settings);
});
app.get("/api/cms", (_req, res) => {
  const store = loadStore();
  res.json(store.cmsPublished);
});
app.post("/api/newsletter", (req, res) => {
  const parsed = z2.object({
    email: z2.string().trim().email().max(120),
    name: z2.string().trim().max(80).optional(),
    source: z2.enum(["footer", "popup", "checkout", "manual"]).default("footer")
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please provide a valid email address." });
    return;
  }
  const store = loadStore();
  const email = parsed.data.email.toLowerCase();
  if (!store.newsletter.some((n) => n.email.toLowerCase() === email)) {
    store.newsletter.unshift({
      id: `nl-${crypto4.randomUUID().slice(0, 8)}`,
      email,
      name: parsed.data.name,
      source: parsed.data.source,
      status: "subscribed",
      subscribedAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    saveStore(store);
  }
  res.status(201).json({ subscribed: true });
});
app.post("/api/reviews", (req, res) => {
  const parsed = z2.object({
    customerName: z2.string().trim().min(2).max(80),
    customerEmail: z2.string().trim().email().optional(),
    dishId: z2.string().max(80).optional(),
    rating: z2.number().int().min(1).max(5),
    comment: z2.string().trim().min(5).max(800)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please provide your name, rating, and a short review." });
    return;
  }
  const store = loadStore();
  const dish = parsed.data.dishId ? store.menu.find((m) => m.id === parsed.data.dishId) : void 0;
  const rev = {
    id: `rev-${crypto4.randomUUID().slice(0, 8)}`,
    customerName: parsed.data.customerName,
    customerEmail: parsed.data.customerEmail,
    dishId: dish?.id,
    dishName: dish?.name,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
    verified: Boolean(parsed.data.customerEmail && store.orders.some((o) => o.customerEmail.toLowerCase() === parsed.data.customerEmail.toLowerCase())),
    status: "pending",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  store.reviews.unshift(rev);
  pushNotification(store, {
    category: "review",
    severity: "info",
    title: `New ${rev.rating}-Star Review`,
    message: `${rev.customerName} reviewed ${rev.dishName || "Q\u012Bngl\xEDn House"}.`,
    entityRoute: "reviews"
  });
  saveStore(store);
  res.status(201).json({ review: rev });
});
app.post("/api/campaigns/:id/event", (req, res) => {
  const type = req.body?.type;
  if (type !== "impression" && type !== "click") {
    res.status(400).json({ error: "Invalid event type." });
    return;
  }
  const store = loadStore();
  const cmp = store.campaigns.find((c) => c.id === req.params.id);
  if (cmp) {
    if (type === "impression") cmp.impressions += 1;
    if (type === "click") cmp.clicks += 1;
    saveStore(store);
  }
  res.json({ ok: true });
});
var registerSchema = z2.object({
  name: z2.string().trim().min(2).max(80),
  email: z2.string().trim().email().max(120),
  phone: z2.string().trim().min(5).max(30).optional().default(""),
  password: z2.string().min(8).max(128)
});
var loginSchema = z2.object({
  email: z2.string().trim().email().max(120),
  password: z2.string().min(1).max(128)
});
app.post("/api/auth/register", (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please provide a valid name, email, and password (8+ characters)." });
    return;
  }
  const store = loadStore();
  const normalizedEmail = parsed.data.email.toLowerCase();
  if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    res.status(409).json({ error: "An account with this email already exists." });
    return;
  }
  const newUser = {
    id: `usr-${crypto4.randomUUID()}`,
    name: parsed.data.name,
    email: normalizedEmail,
    phone: parsed.data.phone,
    passwordHash: hashPassword(parsed.data.password),
    role: "customer",
    addresses: [],
    favorites: [],
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  store.users.push(newUser);
  saveStore(store);
  const token = createSessionToken({ sub: newUser.id, email: newUser.email, role: "customer" });
  res.status(201).json({ token, user: toPublicUser(newUser) });
});
app.post("/api/auth/login", (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter your email and password." });
    return;
  }
  const store = loadStore();
  const normalizedEmail = parsed.data.email.toLowerCase();
  const user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }
  const token = createSessionToken({ sub: user.id, email: user.email, role: user.role });
  res.json({ token, user: toPublicUser(user) });
});
app.get("/api/auth/me", requireAuth, (req, res) => {
  if (req.auth?.role === "admin" && req.auth.sub === "admin-root") {
    res.json({
      user: {
        id: "admin-root",
        name: "Restaurant Director",
        email: req.auth.email,
        phone: "",
        role: "admin",
        addresses: [],
        favorites: [],
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    });
    return;
  }
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: "Account not found." });
    return;
  }
  res.json({ user: toPublicUser(user) });
});
app.get("/api/auth/admin/status", (_req, res) => {
  const store = loadStore();
  const envPasscode = getEnvAdminPasscode();
  const configured = envPasscode.length > 0 || Boolean(store.adminCredentialHash);
  res.json({
    configured,
    source: envPasscode.length > 0 ? "env" : store.adminCredentialHash ? "claimed" : "unclaimed"
  });
});
var adminPasswordSchema = z2.object({
  password: z2.string().min(8).max(128)
});
app.post("/api/auth/admin/bootstrap", (req, res) => {
  const store = loadStore();
  if (getEnvAdminPasscode().length > 0 || store.adminCredentialHash) {
    res.status(409).json({ error: "Admin password is already configured." });
    return;
  }
  const parsed = adminPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Choose an admin password of at least 8 characters." });
    return;
  }
  store.adminCredentialHash = hashPassword(parsed.data.password);
  saveStore(store);
  const token = createSessionToken({
    sub: "admin-root",
    name: "Restaurant Director",
    email: store.settings.email || "admin@qinglinhouse.com",
    role: "admin",
    adminRole: "super_admin",
    permissions: ALL_PERMISSIONS
  });
  res.status(201).json({
    token,
    user: {
      id: "admin-root",
      name: "Restaurant Director",
      email: store.settings.email,
      phone: store.settings.phone,
      role: "admin",
      adminRole: "super_admin",
      permissions: ALL_PERMISSIONS,
      addresses: [],
      favorites: [],
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    }
  });
});
app.post("/api/auth/admin/login", (req, res) => {
  const parsed = z2.object({
    email: z2.string().trim().email().max(120).optional(),
    password: z2.string().min(1).max(128)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter your admin password." });
    return;
  }
  const store = loadStore();
  if (parsed.data.email) {
    const email = parsed.data.email.toLowerCase();
    const staff = store.adminStaff.find((s) => s.email.toLowerCase() === email && s.active);
    if (staff && verifyPassword(parsed.data.password, staff.passwordHash)) {
      staff.lastLoginAt = (/* @__PURE__ */ new Date()).toISOString();
      recordAudit(store, { actorId: staff.id, actorName: staff.name, actorRole: staff.role, action: "ADMIN_LOGIN", entity: "auth", details: `${staff.email} signed in.` });
      saveStore(store);
      const token2 = createSessionToken({
        sub: staff.id,
        name: staff.name,
        email: staff.email,
        role: "admin",
        adminRole: staff.role,
        permissions: staff.permissions
      });
      res.json({
        token: token2,
        user: {
          id: staff.id,
          name: staff.name,
          email: staff.email,
          phone: "",
          role: "admin",
          adminRole: staff.role,
          permissions: staff.permissions,
          addresses: [],
          favorites: [],
          createdAt: staff.createdAt
        }
      });
      return;
    }
    res.status(401).json({ error: "Invalid staff email or password." });
    return;
  }
  const envPasscode = getEnvAdminPasscode();
  const valid = envPasscode.length > 0 ? constantTimeEqualString(parsed.data.password, envPasscode) : store.adminCredentialHash ? verifyPassword(parsed.data.password, store.adminCredentialHash) : false;
  if (!valid) {
    res.status(401).json({ error: "Invalid admin password." });
    return;
  }
  recordAudit(store, { actorId: "admin-root", actorName: "Restaurant Director", actorRole: "super_admin", action: "ADMIN_LOGIN", entity: "auth", details: "Super Admin signed in via passcode." });
  saveStore(store);
  const token = createSessionToken({
    sub: "admin-root",
    name: "Restaurant Director",
    email: store.settings.email || "admin@qinglinhouse.com",
    role: "admin",
    adminRole: "super_admin",
    permissions: ALL_PERMISSIONS
  });
  res.json({
    token,
    user: {
      id: "admin-root",
      name: "Restaurant Director",
      email: store.settings.email,
      phone: store.settings.phone,
      role: "admin",
      adminRole: "super_admin",
      permissions: ALL_PERMISSIONS,
      addresses: [],
      favorites: [],
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    }
  });
});
var profileUpdateSchema = z2.object({
  name: z2.string().trim().min(2).max(80),
  phone: z2.string().trim().max(30).optional().default("")
});
app.put("/api/account/profile", requireAuth, (req, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid profile details." });
    return;
  }
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: "Account not found." });
    return;
  }
  user.name = parsed.data.name;
  user.phone = parsed.data.phone;
  saveStore(store);
  res.json({ user: toPublicUser(user) });
});
var addressSchema = z2.object({
  label: z2.string().trim().min(1).max(40),
  street: z2.string().trim().min(3).max(160),
  city: z2.string().trim().min(2).max(80),
  postalCode: z2.string().trim().min(3).max(20),
  notes: z2.string().trim().max(160).optional()
});
app.post("/api/account/addresses", requireAuth, (req, res) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please complete all required address fields." });
    return;
  }
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: "Account not found." });
    return;
  }
  user.addresses.push({ id: `addr-${crypto4.randomUUID()}`, ...parsed.data });
  saveStore(store);
  res.status(201).json({ user: toPublicUser(user) });
});
app.delete("/api/account/addresses/:id", requireAuth, (req, res) => {
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: "Account not found." });
    return;
  }
  user.addresses = user.addresses.filter((a) => a.id !== req.params.id);
  saveStore(store);
  res.json({ user: toPublicUser(user) });
});
app.post("/api/account/favorites/:dishId", requireAuth, (req, res) => {
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.auth?.sub);
  if (!user) {
    res.status(404).json({ error: "Account not found." });
    return;
  }
  const dishId = String(req.params.dishId);
  if (!store.menu.some((d) => d.id === dishId)) {
    res.status(404).json({ error: "Dish not found." });
    return;
  }
  if (user.favorites.includes(dishId)) {
    user.favorites = user.favorites.filter((id) => id !== dishId);
  } else {
    user.favorites.push(dishId);
  }
  saveStore(store);
  res.json({ user: toPublicUser(user) });
});
app.get("/api/account/history", requireAuth, (req, res) => {
  const store = loadStore();
  const uid = req.auth?.sub;
  const email = (req.auth?.email || "").toLowerCase();
  const orders = store.orders.filter((o) => o.userId === uid || o.customerEmail.toLowerCase() === email).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const reservations = store.reservations.filter((r) => r.userId === uid || r.guestEmail.toLowerCase() === email).sort((a, b) => b.date.localeCompare(a.date));
  res.json({ orders, reservations });
});
app.post("/api/coupons/validate", (req, res) => {
  const parsed = z2.object({
    code: z2.string().trim().min(2).max(32),
    subtotal: z2.number().nonnegative().max(1e5)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a valid promo code." });
    return;
  }
  const store = loadStore();
  const code = parsed.data.code.toUpperCase();
  const coupon = store.coupons.find((c) => c.code.toUpperCase() === code && c.active);
  if (!coupon) {
    res.status(404).json({ error: "Promo code not found or inactive." });
    return;
  }
  if (coupon.expiresAt && coupon.expiresAt < (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)) {
    res.status(400).json({ error: "This promo code has expired." });
    return;
  }
  if (parsed.data.subtotal < coupon.minOrder) {
    res.status(400).json({ error: `Minimum order of $${coupon.minOrder.toFixed(2)} required for ${coupon.code}.` });
    return;
  }
  const discount = coupon.type === "percent" ? Number((parsed.data.subtotal * coupon.value / 100).toFixed(2)) : Math.min(coupon.value, parsed.data.subtotal);
  res.json({
    code: coupon.code,
    description: coupon.description,
    discount,
    type: coupon.type,
    value: coupon.value
  });
});
var orderCreateSchema = z2.object({
  customerName: z2.string().trim().min(2).max(80),
  customerEmail: z2.string().trim().email().max(120),
  customerPhone: z2.string().trim().min(5).max(30),
  type: z2.enum(["delivery", "pickup"]),
  address: z2.string().trim().max(240).optional(),
  couponCode: z2.string().trim().max(32).optional(),
  paymentMethod: z2.enum(["card", "apple_pay", "cash_on_pickup"]),
  notes: z2.string().trim().max(300).optional(),
  items: z2.array(
    z2.object({
      menuItemId: z2.string().min(1).max(80),
      quantity: z2.number().int().min(1).max(30),
      selectedOptions: z2.record(z2.string(), z2.string()).optional().default({}),
      specialInstructions: z2.string().trim().max(180).optional()
    })
  ).min(1).max(50)
});
app.post("/api/orders", attachOptionalAuth, (req, res) => {
  const parsed = orderCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please review your order details and contact information." });
    return;
  }
  if (parsed.data.type === "delivery" && (!parsed.data.address || parsed.data.address.length < 6)) {
    res.status(400).json({ error: "Please enter a delivery address." });
    return;
  }
  const store = loadStore();
  const orderItems = [];
  let subtotal = 0;
  for (const line of parsed.data.items) {
    const dish = store.menu.find((m) => m.id === line.menuItemId);
    if (!dish || !dish.available) {
      res.status(400).json({ error: `One of the selected dishes is currently unavailable.` });
      return;
    }
    let unitPrice = dish.discountPrice ?? dish.price;
    const sanitizedOptions = {};
    if (dish.customizations) {
      for (const group of dish.customizations) {
        const chosenLabel = line.selectedOptions[group.name];
        const matched = group.options.find((opt) => opt.label === chosenLabel);
        if (matched) {
          unitPrice += matched.priceDelta;
          sanitizedOptions[group.name] = matched.label;
        } else if (group.required && group.options[0]) {
          unitPrice += group.options[0].priceDelta;
          sanitizedOptions[group.name] = group.options[0].label;
        }
      }
    }
    subtotal += unitPrice * line.quantity;
    orderItems.push({
      menuItemId: dish.id,
      name: dish.name,
      unitPrice: Number(unitPrice.toFixed(2)),
      unitCost: estimateDishCost(dish),
      quantity: line.quantity,
      selectedOptions: sanitizedOptions,
      specialInstructions: line.specialInstructions
    });
  }
  subtotal = Number(subtotal.toFixed(2));
  let discount = 0;
  let appliedCoupon;
  if (parsed.data.couponCode) {
    const code = parsed.data.couponCode.toUpperCase();
    const coupon = store.coupons.find((c) => c.code.toUpperCase() === code && c.active);
    if (coupon && subtotal >= coupon.minOrder && (!coupon.expiresAt || coupon.expiresAt >= (/* @__PURE__ */ new Date()).toISOString().slice(0, 10))) {
      discount = coupon.type === "percent" ? Number((subtotal * coupon.value / 100).toFixed(2)) : Math.min(coupon.value, subtotal);
      appliedCoupon = coupon.code;
      coupon.usageCount += 1;
    }
  }
  const deliveryFee = parsed.data.type === "delivery" && subtotal < store.settings.freeDeliveryThreshold ? store.settings.deliveryFee : 0;
  const taxable = Math.max(0, subtotal - discount);
  const tax = Number((taxable * store.settings.taxRate).toFixed(2));
  const total = Number((taxable + deliveryFee + tax).toFixed(2));
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const nextNum = 1046 + store.orders.length;
  const order = {
    id: `ord-${crypto4.randomUUID()}`,
    orderNumber: `QL-${nextNum}`,
    userId: req.auth?.role === "customer" ? req.auth.sub : void 0,
    customerName: parsed.data.customerName,
    customerEmail: parsed.data.customerEmail.toLowerCase(),
    customerPhone: parsed.data.customerPhone,
    type: parsed.data.type,
    address: parsed.data.type === "delivery" ? parsed.data.address : void 0,
    items: orderItems,
    subtotal,
    discount,
    couponCode: appliedCoupon,
    deliveryFee,
    tax,
    total,
    paymentMethod: parsed.data.paymentMethod,
    paymentStatus: parsed.data.paymentMethod === "cash_on_pickup" ? "pending" : "paid",
    status: "pending",
    createdAt: now,
    updatedAt: now,
    notes: parsed.data.notes
  };
  store.orders.unshift(order);
  if (appliedCoupon) {
    const cmp = store.campaigns.find((c) => c.couponCode?.toUpperCase() === appliedCoupon && c.status === "active");
    if (cmp) cmp.conversions += 1;
  }
  if (store.systemConfig.loyalty.enabled) {
    const emailKey = order.customerEmail.toLowerCase();
    const earned = Math.round(order.subtotal * store.systemConfig.loyalty.pointsPerDollar);
    let member = store.loyaltyMembers.find((m) => m.email.toLowerCase() === emailKey);
    if (!member) {
      member = {
        id: `loy-${crypto4.randomUUID().slice(0, 8)}`,
        email: emailKey,
        name: order.customerName,
        points: 0,
        tier: "Jade",
        lifetimeSpent: 0,
        ordersCount: 0,
        updatedAt: now
      };
      store.loyaltyMembers.unshift(member);
    }
    member.points += earned;
    member.lifetimeSpent = Number((member.lifetimeSpent + order.total).toFixed(2));
    member.ordersCount += 1;
    member.updatedAt = now;
    const lc = store.systemConfig.loyalty;
    member.tier = member.points >= lc.platinumThreshold ? "Imperial" : member.points >= lc.goldThreshold ? "Obsidian" : member.points >= lc.silverThreshold ? "Celadon" : "Jade";
  }
  pushNotification(store, {
    category: "order",
    severity: "info",
    title: `New Order ${order.orderNumber}`,
    message: `${order.customerName} placed a $${order.total.toFixed(2)} ${order.type} order.`,
    entityRoute: "live-orders"
  });
  saveStore(store);
  broadcastAdminEvent("new_order", order);
  res.status(201).json({ order });
});
app.get("/api/reservations/availability", (req, res) => {
  const date = String(req.query.date || "");
  const time = String(req.query.time || "");
  const guests = Math.max(1, Math.min(20, Number(req.query.guests) || 2));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    res.status(400).json({ error: "Provide a valid date and time." });
    return;
  }
  const store = loadStore();
  const bookedTableIds = new Set(
    store.reservations.filter((r) => r.date === date && r.time === time && r.status !== "cancelled" && r.status !== "completed").map((r) => r.tableId)
  );
  const tables = store.tables.map((table) => ({
    ...table,
    isAvailableForSlot: table.available && table.capacity >= guests && !bookedTableIds.has(table.id),
    booked: bookedTableIds.has(table.id),
    tooSmall: table.capacity < guests
  }));
  res.json({ date, time, guests, tables });
});
var reservationCreateSchema = z2.object({
  guestName: z2.string().trim().min(2).max(80),
  guestEmail: z2.string().trim().email().max(120),
  guestPhone: z2.string().trim().min(5).max(30),
  date: z2.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z2.string().regex(/^\d{2}:\d{2}$/),
  guests: z2.number().int().min(1).max(10),
  tableId: z2.string().min(1).max(40),
  occasion: z2.string().trim().max(60).optional(),
  specialRequests: z2.string().trim().max(300).optional()
});
app.post("/api/reservations", attachOptionalAuth, (req, res) => {
  const parsed = reservationCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please complete all reservation fields." });
    return;
  }
  const store = loadStore();
  const table = store.tables.find((t) => t.id === parsed.data.tableId && t.available);
  if (!table) {
    res.status(404).json({ error: "Selected table is not available." });
    return;
  }
  if (table.capacity < parsed.data.guests) {
    res.status(400).json({ error: `${table.name} seats up to ${table.capacity} guests.` });
    return;
  }
  const conflict = store.reservations.some(
    (r) => r.date === parsed.data.date && r.time === parsed.data.time && r.tableId === table.id && r.status !== "cancelled" && r.status !== "completed"
  );
  if (conflict) {
    res.status(409).json({ error: "That table was just reserved for this time slot. Please pick another." });
    return;
  }
  const reservation = {
    id: `res-${crypto4.randomUUID()}`,
    confirmationCode: `QLR-${crypto4.randomInt(1e3, 9999)}`,
    userId: req.auth?.role === "customer" ? req.auth.sub : void 0,
    guestName: parsed.data.guestName,
    guestEmail: parsed.data.guestEmail.toLowerCase(),
    guestPhone: parsed.data.guestPhone,
    date: parsed.data.date,
    time: parsed.data.time,
    guests: parsed.data.guests,
    tableId: table.id,
    tableName: table.name,
    zone: table.zone,
    occasion: parsed.data.occasion,
    specialRequests: parsed.data.specialRequests,
    status: "confirmed",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  store.reservations.unshift(reservation);
  pushNotification(store, {
    category: "reservation",
    severity: "info",
    title: `New Reservation ${reservation.confirmationCode}`,
    message: `${reservation.guestName} \xB7 ${reservation.guests} guests on ${reservation.date} at ${reservation.time} (${reservation.tableName}).`,
    entityRoute: "reservations"
  });
  saveStore(store);
  broadcastAdminEvent("new_reservation", reservation);
  res.status(201).json({ reservation });
});
app.post("/api/contact", (req, res) => {
  const parsed = z2.object({
    name: z2.string().trim().min(2).max(80),
    email: z2.string().trim().email().max(120),
    subject: z2.string().trim().min(2).max(120),
    message: z2.string().trim().min(5).max(1500)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please complete all fields in your message." });
    return;
  }
  const store = loadStore();
  store.messages.unshift({
    id: `msg-${crypto4.randomUUID()}`,
    ...parsed.data,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  saveStore(store);
  res.status(201).json({ received: true });
});
app.get("/api/admin/overview", requireAdmin, (_req, res) => {
  const store = loadStore();
  const validOrders = store.orders.filter((o) => o.status !== "cancelled");
  const totalRevenue = Number(validOrders.reduce((sum, o) => sum + o.total, 0).toFixed(2));
  const pendingOrders = store.orders.filter((o) => o.status === "pending" || o.status === "confirmed" || o.status === "preparing").length;
  const completedOrders = store.orders.filter((o) => o.status === "completed").length;
  const avgOrderValue = validOrders.length > 0 ? Number((totalRevenue / validOrders.length).toFixed(2)) : 0;
  const uniqueCustomerEmails = /* @__PURE__ */ new Set([
    ...store.users.map((u) => u.email.toLowerCase()),
    ...store.orders.map((o) => o.customerEmail.toLowerCase())
  ]);
  const seriesMap = /* @__PURE__ */ new Map();
  for (let i = 6; i >= 0; i--) {
    const d = /* @__PURE__ */ new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    seriesMap.set(key, { revenue: 0, orders: 0 });
  }
  for (const order of validOrders) {
    const dayKey = order.createdAt.slice(0, 10);
    if (seriesMap.has(dayKey)) {
      const entry = seriesMap.get(dayKey);
      entry.revenue = Number((entry.revenue + order.total).toFixed(2));
      entry.orders += 1;
    }
  }
  const revenueSeries = Array.from(seriesMap.entries()).map(([date, vals]) => ({
    date: date.slice(5),
    ...vals
  }));
  const dishStats = /* @__PURE__ */ new Map();
  const categoryStats = /* @__PURE__ */ new Map();
  for (const order of validOrders) {
    for (const item of order.items) {
      const existing = dishStats.get(item.menuItemId) || {
        id: item.menuItemId,
        name: item.name,
        quantity: 0,
        revenue: 0
      };
      existing.quantity += item.quantity;
      existing.revenue = Number((existing.revenue + item.unitPrice * item.quantity).toFixed(2));
      dishStats.set(item.menuItemId, existing);
      const menuMatch = store.menu.find((m) => m.id === item.menuItemId);
      const catId = menuMatch?.category || "other";
      const catName = store.categories.find((c) => c.id === catId)?.name || "Other";
      const catEntry = categoryStats.get(catName) || { revenue: 0, count: 0 };
      catEntry.revenue = Number((catEntry.revenue + item.unitPrice * item.quantity).toFixed(2));
      catEntry.count += item.quantity;
      categoryStats.set(catName, catEntry);
    }
  }
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const upcomingReservations = store.reservations.filter((r) => r.date >= today && r.status !== "cancelled").sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  const payload = {
    metrics: {
      totalRevenue,
      totalOrders: store.orders.length,
      pendingOrders,
      completedOrders,
      activeCustomers: uniqueCustomerEmails.size,
      upcomingReservations: upcomingReservations.length,
      avgOrderValue,
      todayOrders: store.orders.filter((o) => o.createdAt.slice(0, 10) === today).length,
      lowStockCount: store.ingredients.filter((i) => i.stockQty <= i.reorderLevel).length,
      unreadNotifications: store.notifications.filter((n) => !n.read).length
    },
    revenueSeries,
    categorySeries: Array.from(categoryStats.entries()).map(([category, vals]) => ({ category, ...vals })).sort((a, b) => b.revenue - a.revenue).slice(0, 6),
    bestSellers: Array.from(dishStats.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6),
    recentOrders: store.orders.slice(0, 8),
    upcomingReservations: upcomingReservations.slice(0, 6)
  };
  res.json(payload);
});
app.post("/api/admin/upload", requireAdmin, (req, res) => {
  const parsed = z2.object({
    filename: z2.string().min(1).max(100),
    dataUrl: z2.string().min(20).max(55e5)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Provide a valid image file under 4MB." });
    return;
  }
  const match = parsed.data.dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: "Only PNG, JPEG, and WebP images are supported." });
    return;
  }
  const ext = match[1] === "jpeg" ? "jpg" : match[1];
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length > 4 * 1024 * 1024) {
    res.status(400).json({ error: "Image must be smaller than 4MB." });
    return;
  }
  const safeName = `dish-${Date.now()}-${crypto4.randomBytes(4).toString("hex")}.${ext}`;
  const target = path3.resolve(UPLOADS_DIR, safeName);
  if (!target.startsWith(UPLOADS_DIR + path3.sep)) {
    res.status(400).json({ error: "Invalid upload path." });
    return;
  }
  if (!fs3.existsSync(UPLOADS_DIR)) {
    fs3.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  fs3.writeFileSync(target, buffer);
  res.status(201).json({ url: `/uploads/${safeName}` });
});
var menuItemSchema = z2.object({
  name: z2.string().trim().min(2).max(90),
  chineseName: z2.string().trim().max(24).optional().default(""),
  category: z2.string().trim().min(2).max(50),
  description: z2.string().trim().min(5).max(500),
  price: z2.number().positive().max(2e3),
  costPrice: z2.number().nonnegative().max(2e3).nullable().optional(),
  discountPrice: z2.number().positive().max(2e3).nullable().optional(),
  image: z2.string().trim().max(400).optional(),
  artVariant: z2.enum(["celadon", "plum", "bamboo", "porcelain", "lacquer", "tea"]).default("celadon"),
  ingredients: z2.array(z2.string().trim().min(1).max(60)).max(20).default([]),
  dietary: z2.array(z2.enum(["Vegetarian", "Vegan", "Gluten-Free", "Contains Nuts", "Shellfish"])).default([]),
  spiceLevel: z2.union([z2.literal(0), z2.literal(1), z2.literal(2), z2.literal(3)]).default(0),
  featured: z2.boolean().default(false),
  popular: z2.boolean().default(false),
  seasonal: z2.boolean().default(false),
  available: z2.boolean().default(true),
  prepTimeMins: z2.number().int().min(1).max(180).default(15),
  customizations: z2.array(z2.object({
    id: z2.string(),
    name: z2.string(),
    required: z2.boolean().optional(),
    options: z2.array(z2.object({ id: z2.string(), label: z2.string(), priceDelta: z2.number() }))
  })).optional(),
  addons: z2.array(z2.object({
    id: z2.string(),
    name: z2.string(),
    price: z2.number().nonnegative(),
    available: z2.boolean()
  })).optional()
});
app.post("/api/admin/menu", requireAdmin, (req, res) => {
  const parsed = menuItemSchema.safeParse(req.body);
  if (!parsed.success || !isSafeImageUrl(parsed.data.image)) {
    res.status(400).json({ error: "Please verify all dish fields and image URL." });
    return;
  }
  const store = loadStore();
  const item = {
    id: `dish-${crypto4.randomUUID().slice(0, 8)}`,
    ...parsed.data,
    image: parsed.data.image || void 0
  };
  store.menu.unshift(item);
  saveStore(store);
  res.status(201).json({ item });
});
app.put("/api/admin/menu/:id", requireAdmin, (req, res) => {
  const parsed = menuItemSchema.partial().safeParse(req.body);
  if (!parsed.success || !isSafeImageUrl(parsed.data.image)) {
    res.status(400).json({ error: "Invalid dish update data." });
    return;
  }
  const store = loadStore();
  const idx = store.menu.findIndex((m) => m.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: "Dish not found." });
    return;
  }
  store.menu[idx] = { ...store.menu[idx], ...parsed.data };
  saveStore(store);
  res.json({ item: store.menu[idx] });
});
app.delete("/api/admin/menu/:id", requireAdmin, (req, res) => {
  const store = loadStore();
  const before = store.menu.length;
  store.menu = store.menu.filter((m) => m.id !== req.params.id);
  if (store.menu.length === before) {
    res.status(404).json({ error: "Dish not found." });
    return;
  }
  saveStore(store);
  res.json({ deleted: true });
});
app.get("/api/admin/orders", requireAdmin, (_req, res) => {
  const store = loadStore();
  res.json({ orders: store.orders });
});
app.patch("/api/admin/orders/:id", requireAdmin, (req, res) => {
  const validStatuses = [
    "pending",
    "confirmed",
    "preparing",
    "ready",
    "out_for_delivery",
    "completed",
    "cancelled"
  ];
  const parsed = z2.object({
    status: z2.enum(validStatuses),
    paymentStatus: z2.enum(["paid", "pending"]).optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid order status." });
    return;
  }
  const store = loadStore();
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: "Order not found." });
    return;
  }
  const prevStatus = order.status;
  order.status = parsed.data.status;
  if (parsed.data.paymentStatus) order.paymentStatus = parsed.data.paymentStatus;
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  if (parsed.data.status === "preparing" && !order.prepStartedAt) order.prepStartedAt = nowIso;
  if (parsed.data.status === "ready" && !order.readyAt) order.readyAt = nowIso;
  if (parsed.data.status === "completed" && !order.completedAt) order.completedAt = nowIso;
  order.updatedAt = nowIso;
  if (parsed.data.status === "cancelled" && prevStatus !== "cancelled") {
    pushNotification(store, {
      category: "cancelled",
      severity: "warning",
      title: `Order Cancelled: ${order.orderNumber}`,
      message: `${order.customerName}'s order was marked cancelled.`,
      entityRoute: "all-orders"
    });
  }
  saveStore(store);
  broadcastAdminEvent("order_updated", order);
  res.json({ order });
});
app.get("/api/admin/reservations", requireAdmin, (_req, res) => {
  const store = loadStore();
  res.json({ reservations: store.reservations, tables: store.tables });
});
app.patch("/api/admin/reservations/:id", requireAdmin, (req, res) => {
  const validStatuses = ["confirmed", "pending", "seated", "completed", "cancelled"];
  const parsed = z2.object({
    status: z2.enum(validStatuses).optional(),
    tableId: z2.string().min(1).max(40).optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid reservation update." });
    return;
  }
  const store = loadStore();
  const reservation = store.reservations.find((r) => r.id === req.params.id);
  if (!reservation) {
    res.status(404).json({ error: "Reservation not found." });
    return;
  }
  if (parsed.data.status) reservation.status = parsed.data.status;
  if (parsed.data.tableId) {
    const table = store.tables.find((t) => t.id === parsed.data.tableId);
    if (table) {
      reservation.tableId = table.id;
      reservation.tableName = table.name;
      reservation.zone = table.zone;
    }
  }
  saveStore(store);
  res.json({ reservation });
});
app.patch("/api/admin/tables/:id", requireAdmin, (req, res) => {
  const parsed = z2.object({ available: z2.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid table update." });
    return;
  }
  const store = loadStore();
  const table = store.tables.find((t) => t.id === req.params.id);
  if (!table) {
    res.status(404).json({ error: "Table not found." });
    return;
  }
  table.available = parsed.data.available;
  saveStore(store);
  res.json({ table });
});
app.get("/api/admin/customers", requireAdmin, (_req, res) => {
  const store = loadStore();
  const customerMap = /* @__PURE__ */ new Map();
  for (const user of store.users) {
    customerMap.set(user.email.toLowerCase(), {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      registered: true,
      orderCount: 0,
      totalSpent: 0,
      lastOrderAt: null,
      reservationCount: 0
    });
  }
  for (const order of store.orders) {
    const key = order.customerEmail.toLowerCase();
    const existing = customerMap.get(key) || {
      id: `guest-${key}`,
      name: order.customerName,
      email: order.customerEmail,
      phone: order.customerPhone,
      registered: false,
      orderCount: 0,
      totalSpent: 0,
      lastOrderAt: null,
      reservationCount: 0
    };
    existing.orderCount += 1;
    if (order.status !== "cancelled") {
      existing.totalSpent = Number((existing.totalSpent + order.total).toFixed(2));
    }
    if (!existing.lastOrderAt || order.createdAt > existing.lastOrderAt) {
      existing.lastOrderAt = order.createdAt;
    }
    customerMap.set(key, existing);
  }
  for (const r of store.reservations) {
    const key = r.guestEmail.toLowerCase();
    const existing = customerMap.get(key);
    if (existing) {
      existing.reservationCount += 1;
    }
  }
  res.json({
    customers: Array.from(customerMap.values()).sort((a, b) => b.totalSpent - a.totalSpent),
    messages: store.messages.slice(0, 20)
  });
});
app.get("/api/admin/coupons", requireAdmin, (_req, res) => {
  const store = loadStore();
  res.json({ coupons: store.coupons });
});
var couponSchema = z2.object({
  code: z2.string().trim().min(3).max(24),
  description: z2.string().trim().min(3).max(160),
  type: z2.enum(["percent", "fixed"]),
  value: z2.number().positive().max(500),
  minOrder: z2.number().nonnegative().max(1e4),
  active: z2.boolean().default(true),
  expiresAt: z2.string().optional()
});
app.post("/api/admin/coupons", requireAdmin, (req, res) => {
  const parsed = couponSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid coupon details." });
    return;
  }
  const store = loadStore();
  const code = parsed.data.code.toUpperCase();
  if (store.coupons.some((c) => c.code.toUpperCase() === code)) {
    res.status(409).json({ error: "A coupon with this code already exists." });
    return;
  }
  const coupon = {
    id: `cp-${crypto4.randomUUID().slice(0, 8)}`,
    ...parsed.data,
    code,
    usageCount: 0
  };
  store.coupons.unshift(coupon);
  saveStore(store);
  res.status(201).json({ coupon });
});
app.patch("/api/admin/coupons/:id", requireAdmin, (req, res) => {
  const parsed = couponSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid coupon update." });
    return;
  }
  const store = loadStore();
  const coupon = store.coupons.find((c) => c.id === req.params.id);
  if (!coupon) {
    res.status(404).json({ error: "Coupon not found." });
    return;
  }
  Object.assign(coupon, parsed.data);
  if (parsed.data.code) coupon.code = parsed.data.code.toUpperCase();
  saveStore(store);
  res.json({ coupon });
});
app.delete("/api/admin/coupons/:id", requireAdmin, (req, res) => {
  const store = loadStore();
  store.coupons = store.coupons.filter((c) => c.id !== req.params.id);
  saveStore(store);
  res.json({ deleted: true });
});
var settingsSchema = z2.object({
  name: z2.string().trim().min(2).max(80),
  chineseName: z2.string().trim().max(24),
  tagline: z2.string().trim().max(140),
  address: z2.string().trim().min(3).max(160),
  city: z2.string().trim().min(2).max(100),
  phone: z2.string().trim().min(5).max(40),
  email: z2.string().trim().email().max(120),
  currency: z2.string().trim().min(3).max(4),
  taxRate: z2.number().min(0).max(0.3),
  deliveryFee: z2.number().min(0).max(100),
  freeDeliveryThreshold: z2.number().min(0).max(1e3),
  hours: z2.object({
    morning: z2.string().trim().max(80),
    lunch: z2.string().trim().max(80),
    evening: z2.string().trim().max(80),
    weekend: z2.string().trim().max(80)
  }),
  promoBanner: z2.object({
    enabled: z2.boolean(),
    headline: z2.string().trim().max(120),
    subtext: z2.string().trim().max(240),
    couponCode: z2.string().trim().max(32).optional()
  })
});
app.put("/api/admin/settings", requireAdmin, (req, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please check your restaurant settings values." });
    return;
  }
  const store = loadStore();
  store.settings = parsed.data;
  saveStore(store);
  res.json({ settings: store.settings });
});
registerAdminRoutes(app, UPLOADS_DIR);
async function startServer() {
  const isProd = process.env.NODE_ENV === "production" && fs3.existsSync(DIST_DIR);
  if (isProd) {
    app.use(express.static(DIST_DIR));
    app.get("*", (req, res) => {
      if (req.path.startsWith("/api/")) {
        res.status(404).json({ error: "API route not found." });
        return;
      }
      res.sendFile(path3.join(DIST_DIR, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Q\u012Bngl\xEDn House server running on http://localhost:${PORT}`);
  });
}
var isMainModule = typeof process !== "undefined" && Array.isArray(process.argv) && Boolean(process.argv[1]) && (process.argv[1].endsWith("server.ts") || process.argv[1].endsWith("server.js"));
if (!IS_VERCEL2 && isMainModule) {
  startServer().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}
var server_default = app;
export {
  app,
  server_default as default,
  startServer
};
