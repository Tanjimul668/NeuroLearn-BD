// Star milestones: pure "unlocked / not unlocked" flags checked against a child's
// total_stars. Nothing is stored for these - they light up automatically once the
// child crosses the star count, and the parent gives the real-world gift.
export const STAR_MILESTONES = [
  { code: 'milestone-25', stars: 25, title: 'Small Treat' },
  { code: 'milestone-50', stars: 50, title: 'Favourite Snack' },
  { code: 'milestone-100', stars: 100, title: 'Extra Playtime' },
  { code: 'milestone-200', stars: 200, title: 'Choose Weekend Activity' },
  { code: 'milestone-350', stars: 350, title: 'Small Toy' },
  { code: 'milestone-500', stars: 500, title: 'Family Outing' }
];

// Coin shop: real-world rewards a parent "owes" the child once redeemed. Coins are
// earned from every completed learning session and spent here (separate from the
// premium sticker shop, which spends the same coins on in-app stickers instead).
export const COIN_SHOP_ITEMS = [
  { code: 'reward-screen-time', title: '15 Minutes Extra Screen Time', description: 'A little extra tablet or TV time.', cost: 40 },
  { code: 'reward-story-time', title: 'Pick Tonight\u2019s Bedtime Story', description: 'Choose which story gets read tonight.', cost: 30 },
  { code: 'reward-favourite-snack', title: 'Favourite Snack', description: 'A small treat the child loves.', cost: 60 },
  { code: 'reward-park-trip', title: 'Trip to the Park', description: 'A visit to the park or playground.', cost: 120 },
  { code: 'reward-movie-night', title: 'Family Movie Night', description: 'Pick the movie for family movie night.', cost: 150 },
  { code: 'reward-small-toy', title: 'Small Toy', description: 'A small toy of the child\u2019s choice.', cost: 300 }
];
