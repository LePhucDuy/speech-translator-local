import { LANGUAGES } from "../types/transcript";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allowAuto?: boolean;
};

export function LanguageSelector({ label, value, onChange, allowAuto = false }: Props) {
  const options = allowAuto ? LANGUAGES : LANGUAGES.filter((language) => language.code !== "auto");
  return (
    <label className="grid gap-1 text-sm font-medium text-slate-700">
      <span>{label}</span>
      <select
        className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((language) => (
          <option key={language.code} value={language.code}>
            {language.label}
          </option>
        ))}
      </select>
    </label>
  );
}
