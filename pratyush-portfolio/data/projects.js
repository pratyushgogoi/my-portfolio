/**
 * Portfolio Projects Data
 * ---------------------------------------------------------------------------
 * Add, edit, or reorder projects here. Each project automatically appears in
 * the Projects showcase and filters according to its `categories` array.
 *
 * Available filter categories in the UI:
 *   "Arduino", "Electronics", "DIY", "Web"
 *
 * Image tips:
 *   Place dark monochrome images in `assets/images/` and reference them with
 *   a relative path like `"assets/images/my-project.png"`.
 */

window.PROJECTS = [
  {
    id: "countdown-timer",
    index: "01",
    title: "Programmable Countdown Timer",
    subtitle: "Arduino Uno",
    categories: ["Arduino", "Electronics"],
    image: "assets/images/countdown-timer.jpg",
    imageAlt: "Monochrome view of an Arduino Uno on a breadboard with push buttons and a glowing white digital countdown display",
    overview:
      "A hands-on Arduino Uno build focused on creating a configurable countdown timer with push button controls and a digital readout.",
    tools: [
      "Arduino Uno",
      "Breadboard",
      "Push Buttons",
      "Digital Display",
      "Resistors",
      "Jumper Wires"
    ],
    exploring: [
      "Writing non-blocking timing logic in Arduino code",
      "Handling push button input cleanly with debouncing",
      "Driving a digital display from microcontroller pins",
      "Structuring start, pause, and reset states"
    ]
  },
  {
    id: "seven-segment-interfacing",
    index: "02",
    title: "Seven-Segment Display Interfacing",
    subtitle: "Microcontroller Output",
    categories: ["Arduino", "Electronics"],
    image: "assets/images/seven-segment-display.jpg",
    imageAlt: "Close-up monochrome photograph of a glowing white seven-segment display wired to a microcontroller on a dark breadboard",
    overview:
      "Interfacing a seven-segment LED display directly with a microcontroller to understand segment control, wiring layouts, and numeric output.",
    tools: [
      "Seven-Segment LED Display",
      "Microcontroller",
      "Breadboard",
      "Current-Limiting Resistors",
      "Jumper Wires"
    ],
    exploring: [
      "Pin-to-segment mapping for displaying digits",
      "Common anode versus common cathode configurations",
      "Protecting LED segments with series resistors",
      "Basics of multiplexing across multiple digits"
    ]
  },
  {
    id: "electronic-circuits-testing",
    index: "03",
    title: "Electronic Circuits & Component Testing",
    subtitle: "Breadboard Fundamentals",
    categories: ["Electronics"],
    image: "assets/images/component-testing.jpg",
    imageAlt: "Monochrome close-up of multimeter probes testing electronic components on a breadboard circuit",
    overview:
      "Practicing breadboard assembly and using a multimeter to test components, verify circuit paths, and debug simple electronic setups.",
    tools: [
      "Digital Multimeter",
      "Test Probes",
      "Breadboard",
      "Resistors & Passive Components",
      "Jumper Wires"
    ],
    exploring: [
      "Checking voltage, resistance, and continuity",
      "Reading component markings and confirming values",
      "Tracing power rails and signal connections cleanly",
      "Building reliable habits for circuit troubleshooting"
    ]
  },
  {
    id: "old-laptop-diy",
    index: "04",
    title: "Old Laptop Components for DIY",
    subtitle: "Hardware Teardown",
    categories: ["DIY", "Electronics"],
    image: "assets/images/laptop-diy-components.jpg",
    imageAlt: "Monochrome overhead view of an opened older laptop with its internal components neatly laid out on a black surface",
    overview:
      "Disassembling an old laptop to study how its internal hardware fits together and gather components for future DIY electronics experiments.",
    tools: [
      "Old Laptop Hardware",
      "Precision Screwdriver Set",
      "Cooling Fan & Heatsink",
      "Speakers & Ribbon Cables",
      "Organizer Tray"
    ],
    exploring: [
      "Identifying internal assemblies and connector types",
      "Understanding thermal cooling and power layouts",
      "Cataloging reusable parts for beginner DIY builds",
      "Careful disassembly and organized component handling"
    ]
  },
  {
    id: "personal-portfolio-website",
    index: "05",
    title: "Personal Portfolio Website",
    subtitle: "Web Build",
    categories: ["Web"],
    image: "assets/images/portfolio-website.jpg",
    imageAlt: "Monochrome photograph of a laptop showing lines of code in a minimalist dark room",
    overview:
      "This single-page monochrome website designed to share my ECE background, technical interests, and ongoing hands-on projects in one minimal space.",
    tools: [
      "HTML",
      "CSS",
      "JavaScript",
      "HTML5 Canvas",
      "GitHub"
    ],
    exploring: [
      "Responsive layout and monochrome visual hierarchy",
      "Force-directed node graph and starfield animations",
      "Smooth touch-friendly drag, swipe, and filtering",
      "Clean data-driven project management in one file"
    ]
  }
];
