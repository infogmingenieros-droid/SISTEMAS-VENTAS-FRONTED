import { ActionIcon, CopyButton, Tooltip, VisuallyHidden } from "@mantine/core";
import { IconCheck, IconCopy } from "@tabler/icons-react";

/** Copia un valor (número de cuenta, CCI, RUC) al portapapeles y confirma «Copiado». */
export function BotonCopiar({ valor, etiqueta }: { valor: string; etiqueta: string }) {
  return (
    <CopyButton value={valor} timeout={1800}>
      {({ copied, copy }) => (
        <>
          <Tooltip label={copied ? "Copiado" : etiqueta} opened={copied || undefined}>
            <ActionIcon
              variant="subtle"
              color={copied ? "verde" : "gray"}
              size="sm"
              aria-label={etiqueta}
              onClick={copy}
            >
              {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
            </ActionIcon>
          </Tooltip>
          <VisuallyHidden aria-live="polite">{copied ? "Copiado" : ""}</VisuallyHidden>
        </>
      )}
    </CopyButton>
  );
}
