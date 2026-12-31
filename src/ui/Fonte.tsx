import { Linking, Pressable, StyleSheet, Text } from 'react-native';

import { cores, espaco, texto } from './tokens';

/** De onde veio o dado, à vista e com o link. */
export function Fonte({ children, url, noMeio = false }: { children: string; url: string; noMeio?: boolean }) {
  return (
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(url)} style={[styles.fonte, noMeio && { alignItems: 'center' }]}>
      <Text style={[texto.apoio, styles.letra]}>{children}</Text>
    </Pressable>
  );
}

/** De que lista saíram os tópicos. Lista que a pessoa montou não tem fonte pra mostrar. */
export function FonteDosTopicos({ fonte, noMeio }: { fonte: { titulo: string; url: string } | null; noMeio?: boolean }) {
  if (!fonte) return null;
  return <Fonte url={fonte.url} noMeio={noMeio}>{`Tópicos: ${fonte.titulo.replace(/^./, (c) => c.toLowerCase())}`}</Fonte>;
}

const styles = StyleSheet.create({
  fonte: { minHeight: espaco.toque, justifyContent: 'center' },
  letra: { color: cores.apagado, fontSize: 13, textDecorationLine: 'underline' },
});
