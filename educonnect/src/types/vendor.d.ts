// Ambient type declaration for @expo/vector-icons
// The package is installed but its build/ directory may be incomplete in this environment.
// These minimal types satisfy the TypeScript compiler for the Ionicons usage in the student screens.

declare module '@expo/vector-icons' {
  import React from 'react';
  import { ColorValue, TextStyle, ViewStyle } from 'react-native';

  export interface IconProps {
    name: string;
    size?: number;
    color?: ColorValue;
    style?: TextStyle | ViewStyle;
  }

  export class Ionicons extends React.Component<IconProps> {}
  export class MaterialIcons extends React.Component<IconProps> {}
  export class MaterialCommunityIcons extends React.Component<IconProps> {}
  export class FontAwesome extends React.Component<IconProps> {}
  export class FontAwesome5 extends React.Component<IconProps> {}
  export class Feather extends React.Component<IconProps> {}
  export class AntDesign extends React.Component<IconProps> {}
  export class Entypo extends React.Component<IconProps> {}
  export class EvilIcons extends React.Component<IconProps> {}
  export class Foundation extends React.Component<IconProps> {}
  export class Octicons extends React.Component<IconProps> {}
  export class SimpleLineIcons extends React.Component<IconProps> {}
  export class Zocial extends React.Component<IconProps> {}
  export class Fontisto extends React.Component<IconProps> {}
}
