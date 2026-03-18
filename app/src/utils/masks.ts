export function phoneMask(phone: string): string {
  phone = phone.replace(/\D/g, "");
  if (phone.length >= 11) {
    return phone.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  } else {
    return phone.replace(/(\d{2})(\d{1,4})(\d{1,4})/, "($1) $2-$3");
  }
}

export const cnpjMask = (v: string): string =>
  v
    .replace(/\D/g, "")
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})/, "$1/$2")
    .replace(/(\d{4})(\d{2})/, "$1-$2");

export function cpfMask(v: string): string {
  return v
    .replace(/\D/g, "")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})/, "$1-$2")
    .replace(/(-\d{2})\d+?$/, "$1");
}

export const zipMask = (v: string): string => {
  return v.replace(/(\d{5})(\d{3})/, "$1-$2");
};

export const numberMask = (value: string | number, decimals: number) => {
  let num: number;

  if (typeof value === "string") {
    const transformNumberInStringWithoutDecimals = value
      .toString()
      .replace(/\D/g, "");
    const getDividerThatWillBringBackDecimals = Math.pow(10, decimals);

    num =
      parseFloat(transformNumberInStringWithoutDecimals) /
      getDividerThatWillBringBackDecimals;
  } else {
    num = value;
  }

  if (isNaN(num)) {
    return "";
  }

  return num.toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

export function removeMasks(v: string): string {
  return v
    .replace(/\(/g, "")
    .replace(/\)/g, "")
    .replace(/\-/g, "")
    .replace(/\s/g, "")
    .replace(/\./g, "")
    .replace(/\//g, "");
}

export function getOrdinalNumbersInPortuguese(num: number): string {
  if (num == 1) {
    return "primeiro(a)";
  }

  if (num == 2) {
    return "segundo(a)";
  }

  if (num == 3) {
    return "terceiro(a)";
  }

  if (num == 4) {
    return "quarto(a)";
  }

  if (num == 5) {
    return "quinto(a)";
  }

  if (num == 6) {
    return "sexto(a)";
  }

  if (num == 7) {
    return "sétimo(a)";
  }

  if (num == 8) {
    return "oitavo(a)";
  }

  if (num == 9) {
    return "nono(a)";
  }

  if (num == 10) {
    return "décimo(a)";
  }

  return num.toString();
}

export const cpfOrCnpjMask = (value: string) => {
  if (value.length <= 11) {
    return cpfMask(value);
  }

  return cnpjMask(value);
};
