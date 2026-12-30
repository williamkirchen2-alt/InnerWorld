/* The Back Way: islands and ferry rides. */
window.SYD = window.SYD || { areas: [] };

SYD.areas.push({
  id: "harbour", no: 24, name: "On the harbour", short: "Harbour",
  intro: "The cheapest cruise in Sydney is a public ferry, and four of the harbour's islands will let you land. Take a jumper, even in summer.",
  getting: "Everything starts at Circular Quay or Barangaroo. Tap on with Opal, a bank card or your phone. The smaller islands need booking through National Parks on 1300 072 757.",
  places: [
    { id: "cockatoo-island", name: "Cockatoo Island / Wareamah", suburb: "Sydney Harbour", kind: "history", at: [-33.84760, 151.17216],
      why: "It has been a convict prison, a reform school for girls and a giant shipyard. You can wander freely through turbine halls full of dead machinery, sandstone cells and a tunnel straight through the middle of the island.",
      tip: "You can stay the night. Bring a tent or use one of theirs, and have it to yourself once the last ferry goes.",
      best: "Late afternoon", cost: "Free, plus the ferry", mins: 180, hours: "24h", open: "Every day, subject to ferries",
      get: "Ferry from Circular Quay or Barangaroo, about 20 to 30 minutes",
      tags: "free kids nocar rain", link: "https://www.cockatooisland.gov.au/en/visit-us/", checked: 1 },

    { id: "shark-island", name: "Shark Island / Boowambillee", suburb: "Sydney Harbour", kind: "boat", at: [-33.85864, 151.25779],
      why: "A small green island off Rose Bay, with old fig trees, lawns, a grotto and a 360-degree view of the harbour. It's named for its shape, probably. Take a picnic and you're set.",
      tip: "There's no shop. Bring everything, including water, and take it all home again.",
      best: "Early in the school holidays", cost: "$20 return ferry plus $7 landing fee", mins: 210, hours: null, open: "Ferry runs in school holidays",
      shut: [["2026-12-30", "2027-01-02", "No ferry, closed around New Year's Eve"]],
      get: "Captain Cook ferry from Circular Quay, in NSW school holidays",
      tags: "kids nocar", link: "https://www.captaincook.com.au/ferry/shark-island-ferry/", checked: 1 },

    { id: "clark-island", name: "Clark Island / Billong-olola", suburb: "Sydney Harbour", kind: "boat", at: [-33.86316, 151.24107],
      why: "Less than a hectare of rock pools, lawns and shady corners, right in the middle of the harbour. Only a limited number of people can land at once, so it never fills up.",
      tip: "Split a water taxi between a group and it costs less than lunch.",
      best: "Weekdays", cost: "$7 landing fee, plus your boat", mins: 180, hours: "Mo-Su 09:00-17:00", open: "Book a landing time first on 1300 072 757",
      get: "Your own boat, a kayak or a water taxi",
      tags: "kids", link: "https://www.nationalparks.nsw.gov.au/things-to-do/picnic-areas/clark-island", checked: 1 },

    { id: "rodd-island", name: "Rodd Island", suburb: "Iron Cove", kind: "boat", at: [-33.86357, 151.15323],
      why: "In 1888 scientists from Louis Pasteur's lab camped on this island in Iron Cove, trying to win a government prize for killing off Australia's rabbits. The rabbits won. There are still summer houses, palms and an old dance hall.",
      tip: "It's an easy paddle from Leichhardt or Drummoyne.",
      best: "Still mornings", cost: "$7 landing fee, plus your boat", mins: 150, hours: "Mo-Su 09:00-17:00", open: "Book a landing time first on 1300 072 757",
      get: "Your own boat, a kayak or a water taxi",
      tags: "kids", checked: 1 },

    { id: "parramatta-river-ferry", name: "The ferry to Parramatta", suburb: "Parramatta River", kind: "boat", at: [-33.81384, 151.01044],
      why: "The longest public ferry ride in Sydney, around an hour and a half under the bridge, past Cockatoo Island and up a river that shrinks to a creek between mangroves. All for an ordinary fare.",
      tip: "Go up by ferry and come home by train. Sit outside at the back.",
      best: "Friday to Sunday, when the daily Opal cap is lower", cost: "An Opal fare", mins: 100, hours: null, open: "Daily. Low tides sometimes stop it short of Parramatta",
      get: "F3 ferry from Circular Quay or Barangaroo",
      tags: "kids nocar rain flat" },

    { id: "mosman-bay-ferry", name: "The Mosman Bay ferry", suburb: "Mosman Bay", kind: "boat", at: [-33.83852, 151.23226],
      why: "Twenty minutes, four stops and one of the prettiest dead ends on the harbour. The ferry turns up a narrow green inlet with boatsheds and big old houses on both sides, and stops at the end of it.",
      tip: "Get off, walk back along the shore to Cremorne Point, and catch the next one home.",
      best: "Late afternoon", cost: "An Opal fare", mins: 75, hours: null, open: "Daily. Check the timetable",
      get: "F6 ferry from Circular Quay",
      tags: "kids nocar" },

    { id: "watsons-bay-sunset-ferry", name: "The Watsons Bay ferry home at sunset", suburb: "Watsons Bay", kind: "boat", at: [-33.84400, 151.28190],
      why: "Eat your fish and chips, then time the ferry so the sun is going down behind the bridge the whole way back. People pay a hundred dollars for a sunset cruise that does exactly this.",
      tip: "Stand at the front, on the outside deck. Queue early at weekends because it fills up.",
      best: "The boat closest to sunset", cost: "An Opal fare", mins: 45, hours: null, open: "Daily. Check the last boat",
      get: "F9 ferry from Watsons Bay to Circular Quay",
      tags: "kids nocar flat" }
  ]
});
