import { ScrollView, Text, View } from 'react-native';
import { useApp } from '../store';
import { STRATEGIES } from '../engine/strategies';
import { BASICS, GLOSSARY } from '../glossary';
import { Button, C, Card, s } from '../ui';

export default function Learn() {
  const { t, lang, setLang } = useApp();
  const es = lang === 'es';

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <View style={s.between}>
        <Text style={s.h1}>{t.tabLearn}</Text>
        <Button label={t.language} kind="ghost" onPress={() => setLang(es ? 'en' : 'es')} />
      </View>
      <Text style={s.sub}>{t.learnIntro}</Text>

      <Card style={{ borderColor: C.warn }}>
        <Text style={[s.h2, { color: C.warn }]}>{t.disclaimerTitle}</Text>
        <Text style={s.body}>{t.disclaimer}</Text>
      </Card>

      <Card>
        <Text style={s.h2}>{es ? 'Opciones 101' : 'Options 101'}</Text>
        {BASICS.map((b) => {
          const [term, def] = b[lang];
          return (
            <View key={term} style={{ gap: 2 }}>
              <Text style={[s.body, { fontWeight: '700' }]}>{term}</Text>
              <Text style={s.sub}>{def}</Text>
            </View>
          );
        })}
      </Card>

      <Card>
        <Text style={s.h2}>{es ? 'Estrategias' : 'Strategies'}</Text>
        {STRATEGIES.map((st) => (
          <View key={st.id} style={{ gap: 2 }}>
            <Text style={[s.body, { fontWeight: '700' }]}>
              {st.name} <Text style={[s.sub, { fontSize: 12 }]}>· {st.side === 'long' ? t.long : t.short}</Text>
            </Text>
            <Text style={s.sub}>{st.desc[lang]}</Text>
          </View>
        ))}
      </Card>

      <Card>
        <Text style={s.h2}>{t.glossary}</Text>
        {GLOSSARY.map(([enT, enD, esT, esD]) => (
          <View key={enT} style={{ gap: 2 }}>
            <Text style={[s.body, { fontWeight: '700' }]}>{es ? esT : enT}</Text>
            <Text style={s.sub}>{es ? esD : enD}</Text>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}
