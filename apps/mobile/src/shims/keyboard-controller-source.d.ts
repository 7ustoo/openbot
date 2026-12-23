declare module "openbot-keyboard-controller-source/hooks" {
  export { useKeyboardHandler } from "react-native-keyboard-controller";
}

declare module "openbot-keyboard-controller-source/components/hooks/useScrollState" {
  export { default } from "react-native-keyboard-controller/lib/typescript/components/hooks/useScrollState";
}

declare module "openbot-keyboard-controller-source/components/utils/safeScrollTo" {
  export * from "react-native-keyboard-controller/lib/typescript/components/utils/safeScrollTo";
}

declare module "openbot-keyboard-controller-source/components/KeyboardChatScrollView/useChatKeyboard/helpers" {
  export * from "react-native-keyboard-controller/lib/typescript/components/KeyboardChatScrollView/useChatKeyboard/helpers";
}

declare module "openbot-keyboard-controller-source/components/KeyboardChatScrollView/useChatKeyboard/types" {
  export * from "react-native-keyboard-controller/lib/typescript/components/KeyboardChatScrollView/useChatKeyboard/types";
}
