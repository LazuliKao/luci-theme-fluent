declare module "uci" {
  export type IFluentGlobalSection = IAnonymousSection<"global"> & {
    mode?: "light" | "dark" | "auto";
  };

  export type IFluentPackage = IPackage & {
    [K in SectionName]: IFluentGlobalSection;
  };

  export interface IConfigData {
    fluent?: IFluentPackage;
  }
}

export interface RpcRequest<T> {
  args?: T;
}
