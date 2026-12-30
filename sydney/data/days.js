/* The Back Way: ready-made days, and the places left out on purpose.
   Each stop's "id" must match a place id in one of the numbered files. */
window.SYD = window.SYD || { areas: [] };

SYD.days = [
  { id: "harbour-beaches", name: "Seven harbour beaches and a ferry home", when: "Any fine day", how: "Bus to Rose Bay, then on foot", 
    why: "Walk from Rose Bay to Watsons Bay with a swim whenever you feel like one, and finish on the ferry with the sun going down.",
    stops: [
      ["hermitage-track", "1pm", "Start at Bayview Hill Road and keep the water on your left."],
      ["milk-beach", "2pm", "First proper swim."],
      ["nielsen-park", "3pm", "Kiosk, shade and calm water."],
      ["parsley-bay", "4.15pm", "Cross the footbridge."],
      ["kutti-beach", "5pm", "Small, and best at low tide."],
      ["watsons-bay-baths", "5.30pm", "Last swim, then fish and chips."],
      ["watsons-bay-sunset-ferry", "Sunset", "Check the last boat before you order."]
    ] },

  { id: "pool-crawl", name: "The Coogee pool crawl", when: "Summer, small swell", how: "Bus to Coogee, then on foot",
    why: "Six swimming spots in about three kilometres. No two are alike, and four of them are free.",
    stops: [
      ["gordons-bay", "8am", "Bring a mask."],
      ["giles-baths", "9.15am", "Only if the sea is calm."],
      ["ross-jones-pool", "9.45am", "Best around low tide."],
      ["mcivers-baths", "10.15am", "Women and children only. Everyone else can go on to Wylie's."],
      ["wylies-baths", "11am", "Coffee on the deck."],
      ["ivo-rowe-pool", "12.30pm", "Finish by sitting in it up to your neck."]
    ] },

  { id: "metro-food-crawl", name: "Eat your way down the new metro", when: "Saturday, arrive hungry", how: "Metro between every stop",
    why: "The old Bankstown line reopened as a metro on 30 October 2026. That puts four of the best eating streets in Sydney a few minutes apart.",
    stops: [
      ["illawarra-road", "11am", "A pork roll, to share."],
      ["campsie", "12.15pm", "Noodles or a bakery run."],
      ["lakemba", "1.30pm", "Lebanese sweets, or whatever is on the grill."],
      ["bankstown-pho", "3pm", "Finish with pho, if you can."]
    ] },

  { id: "free-city", name: "A city day for nothing", when: "Any day", how: "All on foot, about 5 km",
    why: "The old end of town, a swim at Barangaroo and birdsong in a laneway at dusk. You could do it without opening your wallet.",
    stops: [
      ["rocks-discovery-museum", "10am", "Get your bearings."],
      ["foundation-park", "10.45am", "Climb up through the ruins."],
      ["big-dig", "11.15am", "Look down through the walkways."],
      ["observatory-hill", "12pm", "Lunch on the grass."],
      ["marrinawi-cove", "2pm", "Swim."],
      ["interloop", "4pm", "On your way through Wynyard."],
      ["forgotten-songs", "Dusk", "Wait for the night birds."]
    ] },

  { id: "after-dark", name: "City after dark", when: "Thursday to Saturday", how: "On foot",
    why: "Three bars you'd never find by accident, a tree wearing gold and a very late dinner.",
    stops: [
      ["forgotten-songs", "6.30pm", "Start in the laneway."],
      ["old-mates-place", "7pm", "Go straight up to the roof."],
      ["cantina-ok", "8.15pm", "One mezcal, standing up."],
      ["baxter-inn", "9pm", "Yes, it's the loading dock."],
      ["golden-water-mouth", "10.30pm", "Touch the tree for luck."],
      ["thai-town", "10.40pm", "Dinner."]
    ] },

  { id: "rainy-day", name: "Good, it's raining", when: "Wednesday to Sunday", how: "Train, light rail and short walks",
    why: "Art, noodles, a room full of Shakespeare and an old film. You'll be outside for about twenty minutes all day.",
    stops: [
      ["white-rabbit", "10am", "Start at the top and work down."],
      ["spice-alley", "12pm", "Lunch. Cards only."],
      ["shakespeare-room", "1.45pm", "Small, quiet, free."],
      ["the-tank", "2.30pm", "Open late on Wednesdays."],
      ["golden-age-cinema", "6pm", "Book ahead."]
    ] },

  { id: "ferry-hop-north", name: "North side on foot, from the ferry", when: "Wednesday to Sunday", how: "Ferry, then about 7 km on foot",
    why: "Step off at Cremorne Point and work your way back to the bridge past pools, a cartoonist's cottage and the best garden in Sydney.",
    stops: [
      ["cremorne-point", "9.30am", "Do the loop."],
      ["maccallum-pool", "10.30am", "Swim with the Opera House."],
      ["nutcote", "12pm", "Tea in the garden."],
      ["wendys-garden", "2pm", "Take your time here."],
      ["sawmillers-reserve", "4pm", "Sit on the grass with a drink."]
    ] },

  { id: "turn-right-at-manly", name: "Turn right at Manly", when: "Any day", how: "Ferry, then bus or a hilly walk",
    why: "Skip the Corso. This way you get wild fish, a harbour cove, a quarantine station and the loneliest graveyard with the best view.",
    stops: [
      ["fairy-bower", "9am", "Say hello to the nymphs."],
      ["cabbage-tree-bay", "9.30am", "Snorkel off Shelly Beach."],
      ["collins-flat", "12.30pm", "Picnic. Lots of steps."],
      ["q-station", "2.30pm", "Find the carvings."],
      ["third-quarantine-cemetery", "4pm", "Stay for the light."]
    ] },

  { id: "inner-west-sunday", name: "An inner west Sunday", when: "Sunday", how: "On foot, with a bus or two",
    why: "Market, lunch, beer, art, sunset. In that order.",
    stops: [
      ["addison-road-market", "9.30am", "Reverse Garbage is on the same site."],
      ["illawarra-road", "12pm", "Lunch."],
      ["marrickville-breweries", "1.30pm", "Pick two, not five."],
      ["may-lane", "5pm", "The walls will have changed."],
      ["sydney-park", "Sunset", "Top of the highest hill."]
    ] },

  { id: "old-parramatta", name: "Parramatta, the old way", when: "Friday to Sunday", how: "Train, then on foot",
    why: "Two hundred years of history within a short walk, and a proper Indian dinner at the end of it.",
    stops: [
      ["elizabeth-farm", "10.30am", "Check it's open first."],
      ["hambledon-cottage", "11.45am", "Closed the first Sunday of the month."],
      ["st-johns-cemetery", "1.45pm", "Find the 1791 headstone."],
      ["old-government-house", "2.15pm", "Last entry is 3.30pm."],
      ["harris-park", "5.30pm", "Dinner on Wigram Street."]
    ] },

  { id: "wreck-and-mangroves", name: "Bikes, frogs and a shipwreck", when: "Sunday, with kids", how: "Train or ferry to Olympic Park, bikes if you have them",
    why: "Flat paths the whole way, a heritage train ride and a ship with a forest growing out of it.",
    stops: [
      ["newington-armory", "10am", "Ride the little train, then the playground next door."],
      ["ss-ayrfield", "1pm", "Look from the shoreline."],
      ["badu-mangroves", "2pm", "Spot the crabs."],
      ["brickpit", "3.15pm", "Listen for frogs."]
    ] },

  { id: "bundeena-day", name: "The national park without a car", when: "Any day, before the last ferry", how: "Train and ferry",
    why: "Train to the end of the line, a little ferry, a village, a beach and some of the best rock engravings near Sydney.",
    stops: [
      ["bundeena", "10am", "Sit up the front."],
      ["jibbon", "11am", "Beach first, then the engravings."],
      ["darook-park", "3.30pm", "Back in Cronulla, one more swim."],
      ["oak-park", "4.30pm", "Walk home around the Esplanade."]
    ] },

  { id: "castle-bats-dumplings", name: "A castle, some bats and dumplings", when: "Summer afternoon into evening", how: "Train all the way",
    why: "An odd little trip through the south that ends with your face in a bowl of soup.",
    stops: [
      ["oatley-park", "3.30pm", "Climb the castle, swim below it."],
      ["turrella-flying-foxes", "Sunset", "Be on the grass before the sun goes."],
      ["rockdale-momos", "8.30pm", "Order the soupy ones."]
    ] },

  { id: "hawkesbury-by-train", name: "To the river by train", when: "A weekday", how: "Central Coast train to Hawkesbury River",
    why: "The mail boat in the morning and an island with no cars in the afternoon. Everything leaves from beside the station.",
    stops: [
      ["riverboat-postman", "10am", "Book ahead and check the day."],
      ["dangar-island", "1.45pm", "Late lunch, then walk right round it."]
    ] },

  { id: "palm-beach-end", name: "The far end of the beaches", when: "Sunday, for the lighthouse", how: "Car, or the 199 bus and some walking",
    why: "A brand new cliff walk, a quieter beach, the inside of a lighthouse and a sunset over still water.",
    stops: [
      ["bilgola-coast-walk", "8.30am", "Walk it, swim, walk back."],
      ["whale-beach-pool", "10.30am", "Swim number two."],
      ["barrenjoey-inside", "12.30pm", "Tours run hourly on Sundays, 11am to 3pm."],
      ["clareville", "5.30pm", "Fish and chips, facing west."]
    ] },

  { id: "hawkesbury-loop", name: "The old Hawkesbury drive", when: "A cool, clear day", how: "Car, about 200 km all up",
    why: "Oldest church, oldest square, a free river ferry and a road built by men in leg irons.",
    stops: [
      ["windsor", "9.30am", "Coffee on Thompson Square."],
      ["ebenezer-church", "11am", "Ring first about the scones."],
      ["wisemans-ferry", "12.45pm", "Lunch, then drive onto the ferry."],
      ["old-great-north-road", "1.45pm", "Walk in as far as you like."]
    ] },

  { id: "quiet-mountains", name: "The mountains without the crowds", when: "Midweek, or any day outside summer", how: "Car, or train with fewer stops",
    why: "Gardens, a dirt-road lookout, a lane full of murals and the right place to be at sunset.",
    stops: [
      ["everglades", "10am", "Not Tuesdays."],
      ["katoomba-street-art", "12pm", "Then lunch in Katoomba."],
      ["rhododendron-gardens", "2pm", "October is the month."],
      ["hargraves-lookout", "3.30pm", "Last bit is dirt."],
      ["cahills-lookout", "Sunset", "Bring a jumper."]
    ] }
];

/* Places other lists still send you to. Checked December 2026. */
SYD.leftOut = [
  ["Fort Denison", "Closed all through 2026, and no reopening date."],
  ["Goat Island / Me-mel", "Closed until July 2027."],
  ["Figure Eight Pools", "Waves sweep people off the rocks with no warning. The rangers would like you to go somewhere else, and so would I."],
  ["Mermaids Pool, Tahmoor", "Beautiful, and it has killed people. The sides are sheer and rescue is slow."],
  ["St Michaels Cave, Avalon", "Off limits because of rockfall."],
  ["Washaway Beach and Warriewood Blowhole", "Crumbling cliffs at one, drownings at the other."],
  ["Fairfax Lookouts, North Head", "Shut for works in 2026."],
  ["Lincoln's Rock, Wentworth Falls", "Closed by the council since January 2026."],
  ["Pulpit Rock, Blackheath", "Shut from June 2026. I couldn't confirm it has reopened."],
  ["Minnehaha Falls, Katoomba", "Reports conflict about whether the track is open."],
  ["Upper Gledhill Falls", "National Parks says there's no safe parking or access."],
  ["Mount York and Hartley", "Victoria Pass on the highway is closed until mid-2027, so the drive is a long detour."],
  ["The Queenscliff to Freshwater tunnel", "I couldn't confirm it's open or safe."],
  ["Sydney Jewish Museum", "Closed for rebuilding until about early 2027."],
  ["Wildflower Brewing, The Bearded Tit and Shady Pines Saloon", "All three have closed, though plenty of lists still have them."],
  ["Tank Stream tours", "They run by ballot and I found no dates."],
  ["Drains, tunnels and empty buildings", "If you'd have to trespass, it isn't here."]
];

SYD.checked = "December 2026";
