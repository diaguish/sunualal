import { FormField } from '@/features/patrimoine/FormField';

import type { ProfileFormErrors, ProfileFormValues } from './profile-form';

interface ContactFieldsProps {
  values: ProfileFormValues;
  errors: ProfileFormErrors;
  onChange: (field: keyof ProfileFormValues) => (text: string) => void;
}

/** Nom, adresse et téléphone : ce qui s'écrit en haut des quittances. */
export function ContactFields({ values, errors, onChange }: ContactFieldsProps) {
  return (
    <>
      <FormField
        label="Votre nom, ou celui de votre agence"
        value={values.fullName}
        onChangeText={onChange('fullName')}
        placeholder="Mame Diop"
        autoCapitalize="words"
        autoComplete="name"
        error={errors.fullName}
      />
      <FormField
        label="Adresse (facultatif)"
        value={values.address}
        onChangeText={onChange('address')}
        placeholder="Mermoz, Dakar"
        autoCapitalize="sentences"
        autoComplete="street-address"
      />
      <FormField
        label="Téléphone (facultatif)"
        value={values.phone}
        onChangeText={onChange('phone')}
        placeholder="77 123 45 67"
        keyboardType="phone-pad"
        autoComplete="tel"
        error={errors.phone}
      />
    </>
  );
}
