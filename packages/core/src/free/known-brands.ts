/**
 * Well-known consumer brands by category, used only for the deterministic trademark knockout score.
 * This is a short, hand-kept list of names that are widely sold in India and globally. It is not a trademark
 * database: a name that clears this list can still conflict with a registered mark. Add names by PR.
 */
export const KNOWN_BRANDS: Record<string, string[]> = {
  "food-beverage": ["Haldiram's", "Bikaji", "Amul", "Britannia", "Parle", "Nestle", "Maggi", "Kurkure", "Lays", "Tata Sampann", "Paper Boat", "Raw Pressery", "Yoga Bar", "The Whole Truth", "Slurrp Farm", "Sleepy Owl", "Blue Tokai", "Rage Coffee", "Epigamia", "Too Yumm", "Kellogg's", "Pringles", "Oreo", "Red Bull", "Coca-Cola", "Pepsi", "Bournvita", "Horlicks", "Cadbury", "KitKat"],
  supplements: ["MuscleBlaze", "Optimum Nutrition", "Myprotein", "HealthKart", "Himalaya", "Oziva", "Wellbeing Nutrition", "Kapiva", "Fast&Up", "Power Gummies", "Plix", "Setu", "TrueBasics", "Carbamide Forte", "GNC", "Centrum", "Revital", "Nature Made", "Garden of Life", "Ensure", "Protinex", "Boldfit", "Nutrabay", "Avvatar", "Steadfast", "Labrada", "Dymatize", "Isopure", "Ritual", "Olly"],
  beauty: ["Mamaearth", "Minimalist", "The Derma Co", "Plum", "Sugar", "Lakme", "Nykaa", "Dot & Key", "Mcaffeine", "WOW", "Biotique", "Forest Essentials", "Kama Ayurveda", "Re'equil", "Foxtale", "Pilgrim", "Bella Vita", "The Ordinary", "CeraVe", "Cetaphil", "Neutrogena", "Nivea", "Dove", "Garnier", "L'Oreal", "Maybelline", "Glossier", "Clinique", "Lotus", "Pond's"],
  "home-care": ["Surf Excel", "Ariel", "Tide", "Vim", "Harpic", "Lizol", "Dettol", "Colin", "Domex", "Odonil", "Good Knight", "All Out", "Godrej", "Presto", "Scotch-Brite", "Pee Safe", "Koparo", "Ecoright", "Method", "Seventh Generation"],
  fashion: ["FabIndia", "Biba", "W", "Libas", "Bewakoof", "The Souled Store", "Snitch", "Rare Rabbit", "Allen Solly", "Van Heusen", "Peter England", "Levi's", "Zara", "H&M", "Uniqlo", "Roadster", "Manyavar", "Jockey", "XYXX", "Damensch"],
  "footwear-accessories": ["Bata", "Woodland", "Campus", "Neeman's", "Bacca Bucci", "Red Tape", "Metro", "Mochi", "Nike", "Adidas", "Puma", "Reebok", "Skechers", "Crocs", "Fastrack", "Titan", "Lavie", "Caprese", "Wildcraft", "Baggit"],
  jewellery: ["Tanishq", "CaratLane", "Giva", "Melorra", "BlueStone", "Kalyan", "Malabar", "Joyalukkas", "Mia", "Pandora", "Swarovski", "Tiffany", "Cartier", "Zaveri Pearls", "Salty"],
  "baby-kids": ["Himalaya Baby", "Johnson's", "Pampers", "Huggies", "MamyPoko", "Mamaearth", "The Moms Co", "Mother Sparsh", "FirstCry", "Babyhug", "Chicco", "Cerelac", "Slurrp Farm", "Early Foods", "Sebamed"],
  "pet-care": ["Pedigree", "Drools", "Royal Canin", "Whiskas", "Purepet", "Heads Up For Tails", "Supertails", "Farmina", "Meat Up", "Chappi", "Sheba", "Me-O", "Kennel Kitchen", "Goofy Tails", "Wiggles"],
  "home-kitchen": ["Prestige", "Hawkins", "Pigeon", "Borosil", "Milton", "Cello", "Wonderchef", "Tupperware", "Butterfly", "Bajaj", "Philips", "Kent", "Usha", "Ikea", "The Sleep Company", "Wakefit", "Duroflex", "Sleepwell", "Home Centre", "Chumbak"],
  electronics: ["boAt", "Noise", "Fire-Boltt", "Mivi", "pTron", "JBL", "Sony", "Samsung", "Apple", "OnePlus", "Realme", "Xiaomi", "Portronics", "Zebronics", "Boult", "Ambrane", "Anker", "Skullcandy", "Bose", "Marshall"],
  "sports-fitness": ["Decathlon", "Nivia", "Cosco", "SG", "Yonex", "Li-Ning", "Boldfit", "Cult", "HRX", "Under Armour", "Lululemon", "Gymshark", "Asics", "Strauss", "Kobo"],
  "wellness-ayurveda": ["Patanjali", "Dabur", "Himalaya", "Baidyanath", "Zandu", "Kapiva", "Kama Ayurveda", "Forest Essentials", "Organic India", "Auric", "Vedix", "Sri Sri Tattva", "Jiva", "Charak", "Hamdard"],
  "alcohol-regulated": ["Kingfisher", "Bira 91", "Simba", "Amrut", "Paul John", "Indri", "Rampur", "Royal Stag", "McDowell's", "Old Monk", "Sula", "Fratelli", "Greater Than", "Stranger & Sons", "Budweiser"],
  "gifting-stationery": ["Classmate", "Camlin", "Faber-Castell", "Parker", "Cello", "Doms", "Archies", "Hallmark", "Chumbak", "Ferns N Petals", "IGP", "Papier", "Scholar", "Navneet", "Moleskine"],
};
