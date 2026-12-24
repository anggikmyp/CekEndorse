const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email) {
  const value = (email ?? "").trim();
  if (!value) {
    return "Email wajib diisi.";
  }
  if (!EMAIL_REGEX.test(value)) {
    return "Format email belum valid (contoh: nama@domain.id).";
  }
  if (value.length > 255) {
    return "Email maksimal 255 karakter.";
  }
  return null;
}

export function validatePassword(password, { isLogin = false } = {}) {
  const value = password ?? "";
  if (!value) {
    return "Kata sandi wajib diisi.";
  }
  if (!isLogin && value.length < 8) {
    return "Kata sandi minimal 8 karakter.";
  }
  if (value.length > 128) {
    return "Kata sandi maksimal 128 karakter.";
  }
  return null;
}

export function validateCreatorRegister(values) {
  const errors = {};
  const displayName = (values.displayName ?? "").trim();

  if (!displayName) {
    errors.displayName = "Nama creator wajib diisi.";
  } else if (displayName.length < 2) {
    errors.displayName = "Nama creator minimal 2 karakter.";
  } else if (displayName.length > 100) {
    errors.displayName = "Nama creator maksimal 100 karakter.";
  }

  const emailError = validateEmail(values.email);
  if (emailError) {
    errors.email = emailError;
  }

  const passwordError = validatePassword(values.password);
  if (passwordError) {
    errors.password = passwordError;
  }

  const primaryPlatform = (values.primaryPlatform ?? "").trim();
  if (!primaryPlatform) {
    errors.primaryPlatform = "Pilih platform utama tempat Anda berkarya.";
  } else if (primaryPlatform.length > 50) {
    errors.primaryPlatform = "Platform maksimal 50 karakter.";
  }

  return errors;
}

export function validateBrandRegister(values) {
  const errors = {};
  const brandName = (values.brandName ?? "").trim();

  if (!brandName) {
    errors.brandName = "Nama brand wajib diisi.";
  } else if (brandName.length < 2) {
    errors.brandName = "Nama brand minimal 2 karakter.";
  } else if (brandName.length > 120) {
    errors.brandName = "Nama brand maksimal 120 karakter.";
  }

  const emailError = validateEmail(values.email);
  if (emailError) {
    errors.email = emailError;
  }

  const passwordError = validatePassword(values.password);
  if (passwordError) {
    errors.password = passwordError;
  }

  const businessCategory = (values.businessCategory ?? "").trim();
  if (!businessCategory) {
    errors.businessCategory = "Pilih jenis / lini usaha brand Anda.";
  } else if (businessCategory.length > 80) {
    errors.businessCategory = "Jenis usaha maksimal 80 karakter.";
  }

  return errors;
}

export function validateLogin(values) {
  const errors = {};
  const emailError = validateEmail(values.email);
  if (emailError) {
    errors.email = emailError;
  }

  const passwordError = validatePassword(values.password, { isLogin: true });
  if (passwordError) {
    errors.password = passwordError;
  }

  return errors;
}
