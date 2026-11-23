import { Badge, type BadgeProps } from "@mantine/core";

/** «Activo/Inactivo» (o los textos indicados) con color de estado e indicador textual. */
export function InsigniaActivo({
  activo,
  textos = ["Activo", "Inactivo"],
  ...props
}: { activo: boolean; textos?: [string, string] } & BadgeProps) {
  return (
    <Badge color={activo ? "verde" : "gray"} variant="light" radius="sm" {...props}>
      {activo ? textos[0] : textos[1]}
    </Badge>
  );
}

export function InsigniaMoneda({ moneda }: { moneda: string }) {
  return (
    <Badge color={moneda === "USD" ? "blue" : "gray"} variant="outline" radius="sm">
      {moneda}
    </Badge>
  );
}
