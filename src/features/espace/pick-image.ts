import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync } from 'expo-image-picker';

/** Assez net sur une quittance A4, et léger à envoyer sur un réseau mobile. */
const MAX_SIDE = 600;

/** Ouvre les photos du téléphone ; renvoie l'image réduite en PNG (base64), ou `undefined` si rien n'est choisi. */
export async function pickImage(): Promise<string | undefined> {
  const { canceled, assets } = await launchImageLibraryAsync({ mediaTypes: ['images'] });
  if (canceled) return undefined;

  const { uri, width, height } = assets[0];
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > MAX_SIDE) context.resize(width >= height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  const image = await context.renderAsync();
  const { base64 } = await image.saveAsync({ format: SaveFormat.PNG, base64: true });
  return base64;
}
