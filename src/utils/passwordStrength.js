export const validatePassword = (password) => {
  const rules = {
    length: password.length >= 8,
    upperCase: /[A-Z]/.test(password),
    lowerCase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    specialChar: /[^A-Za-z0-9]/.test(password),
  };

  const passed = Object.values(rules).filter(Boolean).length;
  let strength = "Weak";
  if (passed >= 4) strength = "Strong";
  else if (passed === 3) strength = "Medium";

  return { rules, strength };
};
