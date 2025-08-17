import { XMLBuilder } from "fast-xml-parser"
import type { FileContent } from "../file/FileService.js"

const xmlBuilder = new XMLBuilder({
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  ignoreAttributes: false,
  format: true,
  indentBy: "  ",
  suppressEmptyNode: false,
  suppressBooleanAttributes: false,
  preserveOrder: false,
  unpairedTags: [],
  stopNodes: [],
  commentPropName: "#comment",
  cdataPropName: "#cdata"
})

export const formatContextOutputAsXml = (files: ReadonlyArray<FileContent>, prompt?: string): string => {
  const xmlData: any = {
    files: {
      file: files.map((file) => ({
        "@_path": file.path,
        "#text": file.content
      }))
    }
  }

  if (prompt) {
    xmlData.prompt = prompt
  }

  return xmlBuilder.build(xmlData)
}
