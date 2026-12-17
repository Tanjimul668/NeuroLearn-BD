

const twemojiBase = 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg';
function img(codePoint) {
  return `${twemojiBase}/${codePoint}.svg`;
}

function opts(correct, distractors) {
  return { correctAnswer: correct, options: [correct, ...distractors] };
}

const categoryContent = {

  fruits: [
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f34e'), ...opts('Apple', ['Banana', 'Ball', 'Cat']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f34c'), ...opts('Banana', ['Apple', 'Dog', 'Car']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f34a'), ...opts('Orange', ['Apple', 'Fish', 'House']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f347'), ...opts('Grapes', ['Banana', 'Duck', 'Ball']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f349'), ...opts('Watermelon', ['Apple', 'Cat', 'Car']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f353'), ...opts('Strawberry', ['Orange', 'Dog', 'House']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f34d'), ...opts('Pineapple', ['Banana', 'Fish', 'Ball']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f96d'), ...opts('Mango', ['Grapes', 'Cat', 'Car']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f352'), ...opts('Cherry', ['Apple', 'Duck', 'House']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f350'), ...opts('Pear', ['Orange', 'Dog', 'Ball']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f34b'), ...opts('Lemon', ['Banana', 'Fish', 'Car']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f351'), ...opts('Peach', ['Grapes', 'Cat', 'House']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f95d'), ...opts('Kiwi', ['Apple', 'Duck', 'Ball']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f965'), ...opts('Coconut', ['Orange', 'Dog', 'Car']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f348'), ...opts('Melon', ['Banana', 'Fish', 'House']) }
  ],
  animals: [
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f431'), ...opts('Cat', ['Dog', 'Ball', 'Car']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f436'), ...opts('Dog', ['Cat', 'Apple', 'House']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f41f'), ...opts('Fish', ['Duck', 'Banana', 'Ball']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f986'), ...opts('Duck', ['Fish', 'Apple', 'House']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f426'), ...opts('Bird', ['Cat', 'Dog', 'Car']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f42e'), ...opts('Cow', ['Pig', 'Ball', 'House']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f437'), ...opts('Pig', ['Cow', 'Fish', 'Car']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f434'), ...opts('Horse', ['Cow', 'Dog', 'Ball']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f414'), ...opts('Chicken', ['Duck', 'Bird', 'House']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f430'), ...opts('Rabbit', ['Cat', 'Pig', 'Car']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f981'), ...opts('Lion', ['Cat', 'Dog', 'Ball']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f418'), ...opts('Elephant', ['Cow', 'Horse', 'House']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f438'), ...opts('Frog', ['Duck', 'Fish', 'Car']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f422'), ...opts('Turtle', ['Frog', 'Fish', 'Ball']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f41d'), ...opts('Bee', ['Bird', 'Duck', 'House']) }
  ],
  'body-parts': [
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f440'), ...opts('Eyes', ['Nose', 'Ear', 'Hand']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f443'), ...opts('Nose', ['Eyes', 'Mouth', 'Hand']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f444'), ...opts('Mouth', ['Nose', 'Ear', 'Foot']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f442'), ...opts('Ear', ['Eyes', 'Mouth', 'Hand']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('270b'), ...opts('Hand', ['Leg', 'Foot', 'Arm']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f9b5'), ...opts('Leg', ['Hand', 'Arm', 'Foot']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f9b6'), ...opts('Foot', ['Hand', 'Leg', 'Arm']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('261d'), ...opts('Finger', ['Hand', 'Foot', 'Ear']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f4aa'), ...opts('Arm', ['Leg', 'Hand', 'Foot']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f445'), ...opts('Tongue', ['Mouth', 'Nose', 'Ear']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f9b7'), ...opts('Tooth', ['Tongue', 'Mouth', 'Eye']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f441'), ...opts('Eye', ['Eyes', 'Nose', 'Ear']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f48b'), ...opts('Lips', ['Mouth', 'Tongue', 'Nose']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f9e0'), ...opts('Brain', ['Eye', 'Ear', 'Tooth']) },
    { prompt: 'এই ছবিটা কী?', imageUrl: img('1f9b4'), ...opts('Bone', ['Brain', 'Hand', 'Foot']) }
  ],

 
  colors: [
    { prompt: 'What color is the sky?', ...opts('Blue', ['Green', 'Pink', 'Black']) },
    { prompt: 'What color is grass?', ...opts('Green', ['Red', 'Yellow', 'Blue']) },
    { prompt: 'What color is a banana?', ...opts('Yellow', ['Blue', 'Black', 'Purple']) },
    { prompt: 'What color is blood?', ...opts('Red', ['Green', 'Orange', 'White']) },
    { prompt: 'What color is snow?', ...opts('White', ['Brown', 'Green', 'Blue']) },
    { prompt: 'What color is coal?', ...opts('Black', ['Pink', 'Yellow', 'White']) },
    { prompt: 'What color is an orange fruit?', ...opts('Orange', ['Blue', 'Black', 'Green']) },
    { prompt: 'Mixing blue and yellow makes which color?', ...opts('Green', ['Red', 'Purple', 'White']) },
    { prompt: 'What color is a strawberry?', ...opts('Red', ['Blue', 'Yellow', 'Black']) },
    { prompt: 'What color is the sun?', ...opts('Yellow', ['Purple', 'Black', 'Blue']) },
    { prompt: 'What color are grapes usually?', ...opts('Purple', ['Orange', 'White', 'Green']) },
    { prompt: 'What color are most clouds?', ...opts('White', ['Black', 'Red', 'Green']) },
    { prompt: 'What color is chocolate?', ...opts('Brown', ['Pink', 'Blue', 'White']) },
    { prompt: 'What color is a rose usually?', ...opts('Red', ['Grey', 'Black', 'White']) },
    { prompt: 'What color is the night sky?', ...opts('Black', ['Yellow', 'Orange', 'Pink']) }
  ],
  shapes: [
    { prompt: 'Which shape has three sides?', ...opts('Triangle', ['Circle', 'Square', 'Rectangle']) },
    { prompt: 'Which shape is perfectly round?', ...opts('Circle', ['Square', 'Triangle', 'Rectangle']) },
    { prompt: 'Which shape has four equal sides?', ...opts('Square', ['Rectangle', 'Triangle', 'Circle']) },
    { prompt: 'Which shape has four sides but is not a square?', ...opts('Rectangle', ['Square', 'Triangle', 'Circle']) },
    { prompt: 'Which shape looks like a diamond?', ...opts('Diamond', ['Circle', 'Square', 'Triangle']) },
    { prompt: 'Which shape has five sides?', ...opts('Pentagon', ['Hexagon', 'Square', 'Triangle']) },
    { prompt: 'Which shape has six sides?', ...opts('Hexagon', ['Pentagon', 'Square', 'Circle']) },
    { prompt: 'A clock is usually shaped like a...?', ...opts('Circle', ['Square', 'Triangle', 'Rectangle']) },
    { prompt: 'A door is usually shaped like a...?', ...opts('Rectangle', ['Circle', 'Triangle', 'Pentagon']) },
    { prompt: 'A pizza slice looks like a...?', ...opts('Triangle', ['Circle', 'Square', 'Hexagon']) },
    { prompt: 'A window is often shaped like a...?', ...opts('Square', ['Triangle', 'Pentagon', 'Circle']) },
    { prompt: 'A stop sign has how many sides?', ...opts('Octagon', ['Circle', 'Triangle', 'Square']) },
    { prompt: 'Which shape has no corners?', ...opts('Circle', ['Square', 'Triangle', 'Rectangle']) },
    { prompt: 'A book is usually shaped like a...?', ...opts('Rectangle', ['Circle', 'Triangle', 'Hexagon']) },
    { prompt: 'A birthday party hat is shaped like a...?', ...opts('Triangle', ['Square', 'Circle', 'Rectangle']) }
  ],
  counting: [
    { prompt: 'How many fingers are on one hand?', ...opts('5', ['4', '6', '3']) },
    { prompt: 'How many legs does a cat have?', ...opts('4', ['2', '3', '5']) },
    { prompt: 'How many eyes do you have?', ...opts('2', ['1', '3', '4']) },
    { prompt: 'How many wheels does a bicycle have?', ...opts('2', ['3', '4', '1']) },
    { prompt: 'How many days are in a week?', ...opts('7', ['5', '6', '8']) },
    { prompt: 'What number comes after 4?', ...opts('5', ['3', '6', '4']) },
    { prompt: 'What number comes before 6?', ...opts('5', ['7', '4', '6']) },
    { prompt: 'How many wheels does a car have?', ...opts('4', ['2', '3', '6']) },
    { prompt: '2 + 1 = ?', ...opts('3', ['2', '4', '5']) },
    { prompt: 'How many months are in a year?', ...opts('12', ['10', '11', '13']) },
    { prompt: 'What number is between 3 and 5?', ...opts('4', ['2', '6', '5']) },
    { prompt: 'How many fingers are on two hands?', ...opts('10', ['8', '9', '12']) },
    { prompt: 'How many sides does a triangle have?', ...opts('3', ['4', '2', '5']) },
    { prompt: 'How many legs does a bird have?', ...opts('2', ['4', '3', '1']) },
    { prompt: 'What number comes after 9?', ...opts('10', ['8', '11', '9']) }
  ],


  addition: [
    { prompt: '1 + 1 = ?', ...opts('2', ['3', '1', '4']) },
    { prompt: '2 + 2 = ?', ...opts('4', ['3', '5', '6']) },
    { prompt: '3 + 3 = ?', ...opts('6', ['5', '7', '8']) },
    { prompt: '4 + 2 = ?', ...opts('6', ['5', '7', '8']) },
    { prompt: '5 + 3 = ?', ...opts('8', ['7', '9', '6']) },
    { prompt: '6 + 1 = ?', ...opts('7', ['6', '8', '9']) },
    { prompt: '2 + 5 = ?', ...opts('7', ['6', '8', '5']) },
    { prompt: '3 + 4 = ?', ...opts('7', ['6', '8', '9']) },
    { prompt: '7 + 2 = ?', ...opts('9', ['8', '10', '7']) },
    { prompt: '4 + 4 = ?', ...opts('8', ['7', '9', '6']) },
    { prompt: '6 + 3 = ?', ...opts('9', ['8', '10', '7']) },
    { prompt: '5 + 5 = ?', ...opts('10', ['9', '11', '8']) },
    { prompt: '8 + 1 = ?', ...opts('9', ['8', '10', '7']) },
    { prompt: '7 + 3 = ?', ...opts('10', ['9', '11', '8']) },
    { prompt: '9 + 1 = ?', ...opts('10', ['9', '11', '8']) }
  ],
  subtraction: [
    { prompt: '5 - 2 = ?', ...opts('3', ['2', '4', '5']) },
    { prompt: '6 - 3 = ?', ...opts('3', ['2', '4', '5']) },
    { prompt: '9 - 4 = ?', ...opts('5', ['4', '6', '3']) },
    { prompt: '10 - 5 = ?', ...opts('5', ['4', '6', '7']) },
    { prompt: '8 - 3 = ?', ...opts('5', ['4', '6', '7']) },
    { prompt: '7 - 2 = ?', ...opts('5', ['4', '6', '3']) },
    { prompt: '10 - 6 = ?', ...opts('4', ['3', '5', '6']) },
    { prompt: '9 - 3 = ?', ...opts('6', ['5', '7', '4']) },
    { prompt: '8 - 4 = ?', ...opts('4', ['3', '5', '6']) },
    { prompt: '6 - 1 = ?', ...opts('5', ['4', '6', '3']) },
    { prompt: '10 - 2 = ?', ...opts('8', ['7', '9', '6']) },
    { prompt: '9 - 5 = ?', ...opts('4', ['3', '5', '6']) },
    { prompt: '7 - 4 = ?', ...opts('3', ['2', '4', '5']) },
    { prompt: '10 - 7 = ?', ...opts('3', ['2', '4', '5']) },
    { prompt: '8 - 6 = ?', ...opts('2', ['1', '3', '4']) }
  ],
  'bangla-vocab': [
    { prompt: 'What is the Bangla word for mother?', ...opts('Ma', ['Baba', 'Bhai', 'Bon']) },
    { prompt: 'What is the Bangla word for father?', ...opts('Baba', ['Ma', 'Bhai', 'Bon']) },
    { prompt: 'What is the Bangla word for brother?', ...opts('Bhai', ['Bon', 'Ma', 'Baba']) },
    { prompt: 'What is the Bangla word for sister?', ...opts('Bon', ['Bhai', 'Ma', 'Baba']) },
    { prompt: 'What is the Bangla word for water?', ...opts('Pani', ['Bhat', 'Ful', 'Gach']) },
    { prompt: 'What is the Bangla word for book?', ...opts('Boi', ['Bari', 'Mach', 'Nodi']) },
    { prompt: 'What is the Bangla word for house?', ...opts('Bari', ['Boi', 'Akash', 'Gach']) },
    { prompt: 'What is the Bangla word for sun?', ...opts('Surjo', ['Chand', 'Akash', 'Nodi']) },
    { prompt: 'What is the Bangla word for moon?', ...opts('Chand', ['Surjo', 'Ful', 'Pani']) },
    { prompt: 'What is the Bangla word for tree?', ...opts('Gach', ['Ful', 'Mach', 'Boi']) },
    { prompt: 'What is the Bangla word for fish?', ...opts('Mach', ['Gach', 'Bari', 'Nodi']) },
    { prompt: 'What is the Bangla word for rice?', ...opts('Bhat', ['Pani', 'Ful', 'Boi']) },
    { prompt: 'What is the Bangla word for flower?', ...opts('Ful', ['Gach', 'Mach', 'Akash']) },
    { prompt: 'What is the Bangla word for sky?', ...opts('Akash', ['Nodi', 'Surjo', 'Bari']) },
    { prompt: 'What is the Bangla word for river?', ...opts('Nodi', ['Akash', 'Pani', 'Gach']) }
  ],
  'gk-bd': [
    { prompt: 'What is the capital of Bangladesh?', ...opts('Dhaka', ['Chittagong', 'Khulna', 'Sylhet']) },
    { prompt: 'What is the national fruit of Bangladesh?', ...opts('Jackfruit', ['Mango', 'Banana', 'Papaya']) },
    { prompt: 'What is the national bird of Bangladesh?', ...opts('Doel', ['Parrot', 'Crow', 'Pigeon']) },
    { prompt: 'What is the national flower of Bangladesh?', ...opts('Shapla', ['Rose', 'Tulip', 'Sunflower']) },
    { prompt: 'What is the national sport of Bangladesh?', ...opts('Kabaddi', ['Cricket', 'Football', 'Hockey']) },
    { prompt: 'What is a major river of Bangladesh?', ...opts('Padma', ['Nile', 'Amazon', 'Thames']) },
    { prompt: 'What language do people speak in Bangladesh?', ...opts('Bangla', ['Hindi', 'Urdu', 'Tamil']) },
    { prompt: 'In what year did Bangladesh gain independence?', ...opts('1971', ['1947', '1965', '1980']) },
    { prompt: 'Who wrote the national anthem of Bangladesh?', ...opts('Rabindranath Tagore', ['Kazi Nazrul Islam', 'Jasimuddin', 'Sukumar Ray']) },
    { prompt: 'What is the currency of Bangladesh?', ...opts('Taka', ['Rupee', 'Dollar', 'Dinar']) },
    { prompt: 'What is the largest city in Bangladesh?', ...opts('Dhaka', ['Sylhet', 'Rajshahi', 'Barisal']) },
    { prompt: 'What are the colors of the Bangladesh flag?', ...opts('Green and Red', ['Blue and White', 'Black and Yellow', 'Red and White']) },
    { prompt: 'What is the national animal of Bangladesh?', ...opts('Royal Bengal Tiger', ['Elephant', 'Lion', 'Deer']) },
    { prompt: 'Which large country borders Bangladesh on most sides?', ...opts('India', ['China', 'Nepal', 'Bhutan']) },
    { prompt: 'What is the name of the longest sea beach, found in Bangladesh?', ...opts("Cox's Bazar", ['Kuakata', 'Saint Martin', 'Sundarbans']) }
  ],
  'science-basic': [
    { prompt: 'We live on which planet?', ...opts('Earth', ['Mars', 'Moon', 'Sun']) },
    { prompt: 'The sun mainly gives us light and...?', ...opts('Heat', ['Rain', 'Wind', 'Snow']) },
    { prompt: 'Water freezes into...?', ...opts('Ice', ['Steam', 'Sand', 'Rock']) },
    { prompt: 'Along with sunlight, plants need ___ to grow.', ...opts('Water', ['Sand', 'Ice', 'Metal']) },
    { prompt: 'We breathe in which gas to live?', ...opts('Oxygen', ['Carbon dioxide', 'Nitrogen', 'Helium']) },
    { prompt: 'Fish mainly live in...?', ...opts('Water', ['Trees', 'Sand', 'Air']) },
    { prompt: 'Which of these animals can fly?', ...opts('Bird', ['Cow', 'Fish', 'Cat']) },
    { prompt: 'The moon is usually seen at...?', ...opts('Night', ['Noon', 'Morning', 'Sunset only']) },
    { prompt: 'Ice is frozen...?', ...opts('Water', ['Air', 'Sand', 'Milk']) },
    { prompt: 'How many main senses do humans have?', ...opts('5', ['3', '4', '6']) },
    { prompt: 'Which planet is closest to the sun?', ...opts('Mercury', ['Earth', 'Venus', 'Mars']) },
    { prompt: 'A rainbow usually has how many colors?', ...opts('7', ['5', '6', '8']) },
    { prompt: 'We see with our...?', ...opts('Eyes', ['Ears', 'Nose', 'Hands']) },
    { prompt: 'We hear with our...?', ...opts('Ears', ['Eyes', 'Nose', 'Tongue']) },
    { prompt: 'Plants make their own food using sunlight in a process called...?', ...opts('Photosynthesis', ['Digestion', 'Respiration', 'Evaporation']) }
  ],
  'english-vocab': [
    { prompt: 'What is the opposite of hot?', ...opts('Cold', ['Warm', 'Soft', 'Big']) },
    { prompt: 'What is the opposite of big?', ...opts('Small', ['Tall', 'Long', 'Wide']) },
    { prompt: 'What is the opposite of up?', ...opts('Down', ['Left', 'Right', 'Near']) },
    { prompt: 'What is the opposite of day?', ...opts('Night', ['Morning', 'Noon', 'Evening']) },
    { prompt: 'What is the opposite of happy?', ...opts('Sad', ['Tired', 'Angry', 'Bored']) },
    { prompt: 'What is the opposite of fast?', ...opts('Slow', ['Quick', 'Loud', 'Quiet']) },
    { prompt: 'What is the opposite of open?', ...opts('Close', ['Push', 'Pull', 'Turn']) },
    { prompt: 'What is the opposite of wet?', ...opts('Dry', ['Cold', 'Hot', 'Warm']) },
    { prompt: 'What is the opposite of long?', ...opts('Short', ['Tall', 'Wide', 'Thin']) },
    { prompt: 'What is the opposite of heavy?', ...opts('Light', ['Soft', 'Hard', 'Round']) },
    { prompt: 'What is the opposite of old?', ...opts('New', ['Young', 'Big', 'Small']) },
    { prompt: 'What is the opposite of full?', ...opts('Empty', ['Round', 'Heavy', 'Light']) },
    { prompt: 'What is the opposite of near?', ...opts('Far', ['Close', 'Small', 'Big']) },
    { prompt: 'What is the opposite of hard?', ...opts('Soft', ['Heavy', 'Light', 'Long']) },
    { prompt: 'What is the opposite of loud?', ...opts('Quiet', ['Bright', 'Dark', 'Fast']) }
  ]
};

export default categoryContent;