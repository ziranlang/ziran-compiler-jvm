#ifndef ZIRAN_JVM_SOURCE_IMPORT_H
#define ZIRAN_JVM_SOURCE_IMPORT_H
#include "../../core/source.h"
#include <string.h>

/* A named package describes its directory below the source root. */
static inline char *jvm_java_path(Source *source, const char *package,
                                  const char *name) {
  const char *slash = strrchr(source->path, '/');
  if (!slash || (package && !strchr(name, '.'))) {
    return NULL;
  }
  size_t root = (size_t)(slash - source->path) + 1;
  if (package) {
    size_t length = strlen(package);
    if (root < length + 2 || source->path[root - length - 2] != '/') {
      return NULL;
    }
    root -= length + 1;
    for (size_t i = 0; i < length; i++) {
      if (source->path[root + i] != (package[i] == '.' ? '/' : package[i])) {
        return NULL;
      }
    }
  }
  size_t n = strlen(name);
  char *file = source_alloc(source->arena, root + n + sizeof(".java"));
  memcpy(file, source->path, root);
  for (size_t i = 0; i < n; i++) {
    file[root + i] = name[i] == '.' ? '/' : name[i];
  }
  strcpy(file + root + n, ".java");
  return file;
}

static inline void jvm_check_package(Frontend *frontend, Source *source,
                                     const char *file, const char *name, size_t at) {
  Source candidate = {.path = file, .arena = source->arena};
  candidate.text = frontend_read_source(frontend, file, &candidate.length);
  Lexer header = {.source = &candidate};
  lex_next(&header);
  if (!strchr(name, '.')) {
    if (token_is(&header, "package")) {
      source_error(source, at, "Java: expected an unnamed package in %s", file);
    }
    return;
  }
  if (!token_take(&header, "package")) {
    source_error(source, at, "Java: %s has no package declaration", file);
  }
  for (const char *part = name, *dot; (dot = strchr(part, '.')); part = dot + 1) {
    size_t length = (size_t)(dot - part);
    if (header.token.kind != TOK_NAME || strlen(header.token.text) != length ||
        strncmp(header.token.text, part, length)) {
      source_error(source, at, "Java: package in %s does not match %s", file, name);
    }
    lex_next(&header);
    if (!token_take(&header, strchr(dot + 1, '.') ? "." : ";")) {
      source_error(source, at, "Java: package in %s does not match %s", file, name);
    }
  }
}
#endif
