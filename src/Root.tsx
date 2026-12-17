import { Composition } from "remotion";
import { Loading } from "./Loading";
import { Welcome } from "./Welcome";
import { SteamExpress } from "./express/SteamExpress";

// Rendered into the apps (see README): the welcome in landscape for desktop and portrait for
// the phone, and the loading loop as a square.
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="Welcome" component={Welcome} durationInFrames={210} fps={30} width={1920} height={1080} />
      <Composition id="WelcomePortrait" component={Welcome} durationInFrames={210} fps={30} width={1080} height={1920} />
      <Composition id="Loading" component={Loading} durationInFrames={60} fps={30} width={512} height={512} />
      <Composition id="SteamExpress" component={SteamExpress} durationInFrames={900} fps={60} width={1280} height={720} />
    </>
  );
};
