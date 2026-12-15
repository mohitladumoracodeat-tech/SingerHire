export function evaluatePasswordStrength(password) {
  if (!password) {
    return {
      score: 0,
      label: '',
      color: 'bg-slate-200',
      textColor: 'text-slate-400',
    };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) {
    return {
      score: 1,
      label: 'Weak',
      color: 'bg-rose-500',
      textColor: 'text-rose-600',
    };
  }
  if (score === 2) {
    return {
      score: 2,
      label: 'Fair',
      color: 'bg-amber-500',
      textColor: 'text-amber-600',
    };
  }
  if (score === 3) {
    return {
      score: 3,
      label: 'Good',
      color: 'bg-blue-500',
      textColor: 'text-blue-600',
    };
  }
  return {
    score: 4,
    label: 'Strong',
    color: 'bg-emerald-500',
    textColor: 'text-emerald-600',
  };
}
