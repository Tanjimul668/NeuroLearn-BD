const correctMessages = ['Excellent!', 'Great Job!', 'Amazing!', 'You Got It!', 'Fantastic!'];
const encouragingMessages = ['Good Try!', "Almost There!", "Let's Try Again!", 'You Are Learning!', 'Keep Going!', 'Nice Effort!'];

export function calculateAge(dateOfBirth) {
  const birthDate = new Date(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }

  return Math.max(age, 0);
}

export function resolveAgeGroup(age) {
  if (age >= 2 && age <= 3) return '2-3';
  if (age >= 4 && age <= 5) return '3-5';
  return '5-8';
}

export function getFriendlyQuestionAgeLabel(ageGroup) {
  const labels = {
    '2-3': 'Age Group 1',
    '3-5': 'Age Group 2',
    '5-8': 'Age Group 3'
  };

  return labels[ageGroup] || 'Age Group 2';
}

export function getResultMessage(score) {
  if (score >= 100) return 'Very Well Done! You are amazing!';
  if (score >= 80) return 'Excellent Work! Keep going!';
  if (score >= 60) return 'Very Good! You are learning well!';
  if (score >= 40) return 'Good Try! You are improving!';
  return 'Great Effort! Keep practicing. You can do it!';
}

export function getCompletionTag(score) {
  if (score >= 100) return 'mastery';
  if (score >= 80) return 'strong';
  if (score >= 60) return 'growing';
  return 'practice';
}

export function getFeedbackMessage(isCorrect) {
  const source = isCorrect ? correctMessages : encouragingMessages;
  return source[Math.floor(Math.random() * source.length)];
}

export function getAdaptiveRecommendation({ score, categoryName, currentLevelLabel }) {
  if (score >= 80) {
    return `Great progress in ${categoryName}. The next session can introduce slightly harder activities from ${currentLevelLabel}.`;
  }

  if (score < 50) {
    return `Keep practicing ${categoryName} with simpler visual examples and a slower pace. A few more guided rounds will help.`;
  }

  return `Continue practicing ${categoryName} with mixed questions, short games, and friendly repetition.`;
}

export function shouldCreateLearningSupportWarning({ overallAverage, repeatedMistakes, weakCategoriesCount }) {
  return overallAverage < 50 && repeatedMistakes >= 3 && weakCategoriesCount >= 1;
}

export function getLearningSupportWarning() {
  return 'Your child may need additional learning support in some areas. This result is not a medical diagnosis. You may continue practicing through the recommended activities. If you have concerns about your child\'s development, please consult a qualified child development professional.';
}

export function getRewardBundle({ score, correctAnswers, streak }) {
  const stars = Math.max(correctAnswers * 2, score >= 80 ? 10 : 0);
  const coins = score >= 80 ? 20 : score >= 60 ? 15 : 10;
  const badgeCodes = [];

  if (score >= 80) badgeCodes.push('learning-star');
  if (score >= 100) badgeCodes.push('perfect-learner');
  if (streak >= 3) badgeCodes.push('streak-builder');

  return { stars, coins, badgeCodes };
}

export function getNextDifficulty(score) {
  if (score >= 80) return 'slightly-harder';
  if (score < 50) return 'easier-practice';
  return 'balanced';
}

export function getProgressLevel(score) {
  if (score >= 80) return 'Strong';
  if (score >= 60) return 'Growing';
  return 'Practice';
}

export function getQuestionAgeGroupFromLabel(label) {
  if (label?.includes('Group 1')) return '2-3';
  if (label?.includes('Group 2')) return '3-5';
  return '5-8';
}