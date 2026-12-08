# Dev Routine (React Native)

Versão em React Native (Expo + TypeScript) do Dev Routine: a mesma rotina gamificada com missões da agenda,
personagem que evolui, destinos para explorar, chama da disciplina, tarefas do dia, sons 8-bit, músicas,
lembretes e o tema Tokyo Night (escuro e claro).

## Seus dados ficam só no celular

- Tudo é salvo no próprio aparelho (AsyncStorage). Não tem conta, login, nuvem nem sincronização.
- A agenda entra por um arquivo `.ics` que você escolhe no celular. O arquivo é lido ali mesmo e não vai para lugar nenhum.
- A única coisa que o app baixa da internet é a previsão do tempo (Open-Meteo, Bauru-SP). Ele não envia nenhum dado seu.
- Se desinstalar o app ou apagar os dados dele, o progresso some. Em Ajustes dá para recomeçar do zero.
- O progresso do app antigo em Flutter não passa para este, porque cada um guarda os dados de um jeito.

## Rodar no celular (modo desenvolvimento)

Precisa do Node.js 20 ou mais novo.

```bash
npm install
npx expo start
```

No celular, instale o **Expo Go** (Play Store ou App Store), abra e leia o QR code que aparece no terminal.
O celular e o computador precisam estar na mesma rede Wi-Fi (se não der, use `npx expo start --tunnel`).

Observação: no Expo Go os lembretes (notificações) podem não funcionar 100% no Android. No APK abaixo funcionam normalmente.

## Gerar o APK para instalar no Android

Opção 1, na nuvem da Expo (mais fácil, conta grátis):

```bash
npx eas-cli login
npx eas-cli build -p android --profile preview
```

No fim ele mostra um link para baixar o `.apk`. Abra o link no celular e instale.

Opção 2, no seu computador (precisa do Android Studio / Android SDK e Java 17):

```bash
npx expo prebuild -p android
cd android
./gradlew assembleRelease
```

O APK fica em `android/app/build/outputs/apk/release/`.

## Checar se está tudo certo

```bash
npm run check
```

Roda o verificador de tipos e um teste rápido das regras do jogo (importar agenda, marcar missões, metas da semana,
destinos, níveis, salvar e ler os dados, gerar os sons).

## Onde fica cada coisa

- `App.tsx`: abre o app, carrega fontes, dados, sons e a barra de abas.
- `src/domain/`: regras do jogo (missões, pontos, níveis, destinos, importação da agenda).
- `src/store.ts`: estado do app e gravação no celular.
- `src/screens/`: telas Explorar, Personagem, Ajustes, mapa e introdução.
- `src/art/` e `src/components/`: pixel art (Skia) e componentes visuais.
- `src/core/`: sons e músicas gerados no próprio app, lembretes, clima e datas.
- `assets/fonts/`: fonte JetBrains Mono (licença OFL).

## Baixar o APK pronto

Cada mudança no branch `react-native` gera um APK novo, com link direto:
https://github.com/g8-fuentes/space-calendar-/releases/download/dev-routine-rn/dev-routine-rn.apk
