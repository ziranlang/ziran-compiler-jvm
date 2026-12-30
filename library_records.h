/* Entries in the compiler's library_variants table. Calendar includes math.h
 * first and owns tentative globals otherwise emitted by these helpers. */
#define JVM_CALENDAR "/src/compiler/shared/jvm/calendar.c"
{JVM_CALENDAR, "jvm-", NULL},
#ifndef ZIRAN_WITHOUT_JAVA
    {"/src/compiler/frontends/java/numeric.c", "jvm-", NULL},
#endif
    {PACKAGE_ID "ziran/javascript/operands.c", "jvm-", JVM_CALENDAR},
    {PACKAGE_ID "ziran/javascript/operators.c", "jvm-", JVM_CALENDAR},
    {PACKAGE_ID "ziran/javascript/string-number.c", "jvm-", JVM_CALENDAR},
#undef JVM_CALENDAR
