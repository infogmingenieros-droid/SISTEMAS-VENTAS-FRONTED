import { Button, CloseButton, Group, Input, Text, ThemeIcon } from "@mantine/core";
import { IconCloudUpload, IconFileSpreadsheet } from "@tabler/icons-react";
import { type DragEvent, useRef, useState } from "react";

function tamanoLegible(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Zona amplia para soltar o elegir el archivo de un extracto. El botón «Seleccionar archivo»
 * abre el selector del sistema (teclado y lector de pantalla); arrastrar y soltar es un atajo.
 * Con el archivo elegido muestra su nombre y tamaño, y permite cambiarlo o quitarlo.
 */
export function ZonaArchivo({
  etiqueta,
  formatos,
  descripcionFormatos,
  archivo,
  alElegir,
}: {
  etiqueta: string;
  /** Extensiones aceptadas por el selector (p. ej. ".csv,.txt,.xlsx"). */
  formatos: string;
  descripcionFormatos: string;
  archivo: File | null;
  alElegir: (archivo: File | null) => void;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const abrir = () => entrada.current?.click();
  const soltar = (evento: DragEvent<HTMLElement>) => {
    evento.preventDefault();
    setArrastrando(false);
    const elegido = evento.dataTransfer.files[0];
    if (elegido) {
      alElegir(elegido);
    }
  };
  return (
    <Input.Wrapper label={etiqueta} labelElement="div">
      <section
        aria-label={`${etiqueta}: suelte aquí el archivo o selecciónelo`}
        className="gm-zona-archivo"
        data-arrastrando={arrastrando || undefined}
        data-con-archivo={archivo ? true : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setArrastrando(true);
        }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={soltar}
      >
        <input
          ref={entrada}
          type="file"
          accept={formatos}
          hidden
          aria-label={etiqueta}
          onChange={(e) => {
            alElegir(e.currentTarget.files?.[0] ?? null);
            // Permite volver a elegir el mismo archivo después de quitarlo.
            e.currentTarget.value = "";
          }}
        />
        {archivo ? (
          <Group justify="space-between" wrap="nowrap" gap="sm" w="100%">
            <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
              <ThemeIcon variant="light" size={40} radius="md" aria-hidden>
                <IconFileSpreadsheet size={22} stroke={1.6} />
              </ThemeIcon>
              <div style={{ minWidth: 0 }}>
                <Text size="sm" fw={600} truncate title={archivo.name}>
                  {archivo.name}
                </Text>
                <Text size="xs" c="dimmed">
                  {tamanoLegible(archivo.size)} · listo para revisar
                </Text>
              </div>
            </Group>
            <Group gap="xs" wrap="nowrap">
              <Button variant="default" size="xs" onClick={abrir}>
                Cambiar
              </Button>
              <CloseButton aria-label="Quitar el archivo" onClick={() => alElegir(null)} />
            </Group>
          </Group>
        ) : (
          <>
            <ThemeIcon variant="light" size={48} radius="xl" aria-hidden>
              <IconCloudUpload size={26} stroke={1.6} />
            </ThemeIcon>
            <Text size="sm" fw={600} ta="center">
              Arrastre el archivo aquí
            </Text>
            <Text size="xs" c="dimmed" ta="center">
              {descripcionFormatos}
            </Text>
            <Button size="sm" variant="light" onClick={abrir} mt={4}>
              Seleccionar archivo
            </Button>
          </>
        )}
      </section>
    </Input.Wrapper>
  );
}
