const rules = [
  ['Food', ['swiggy', 'zomato', 'restaurant', 'grocery', 'cafe', 'dominos']],
  ['Transport', ['uber', 'ola', 'petrol', 'fuel', 'metro', 'bus']],
  ['Shopping', ['amazon', 'flipkart', 'mall', 'myntra']],
  ['Entertainment', ['netflix', 'spotify', 'movie', 'bookmyshow']],
  ['Bills', ['electricity', 'internet', 'mobile recharge', 'broadband', 'water bill']],
  ['Healthcare', ['hospital', 'pharmacy', 'medicine', 'clinic']],
  ['Education', ['course', 'college', 'tuition', 'book']],
  ['Salary', ['salary', 'payroll']],
  ['Freelance', ['freelance', 'client payment']],
  ['Investment', ['mutual fund', 'stocks', 'investment']]
];

export const categorizeTransaction = (title = '', description = '') => {
  const text = `${title} ${description}`.toLowerCase();
  for (const [category, keywords] of rules) {
    if (keywords.some(keyword => text.includes(keyword))) return category;
  }
  return 'Other';
};
