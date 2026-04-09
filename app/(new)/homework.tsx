import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Papicons } from "@getpapillon/papicons";
import { useTheme } from "@react-navigation/native";
import * as Localization from "expo-localization";
import { router } from "expo-router";
import { Check, X } from "lucide-react-native";
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";

import { addCustomHomeworkToDatabase } from "@/database/useHomework";
import { Homework, ReturnFormat } from "@/services/shared/homework";
import { useAccountStore } from "@/stores/account";
import ActionMenu from "@/ui/components/ActionMenu";
import Icon from "@/ui/components/Icon";
import Item, { Trailing } from "@/ui/components/Item";
import List from "@/ui/components/List";
import { NativeHeaderPressable, NativeHeaderSide } from "@/ui/components/NativeHeader";
import Stack from "@/ui/components/Stack";
import Typography from "@/ui/components/Typography";
import { cleanSubjectName } from "@/utils/subjects/name";

type SubjectOption = {
  id: string;
  name: string;
  emoji: string;
  color: string;
};

export default function NewHomeworkScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const locale = Localization.getLocales()[0]?.languageTag;

  const accounts = useAccountStore(state => state.accounts);
  const lastUsedAccount = useAccountStore(state => state.lastUsedAccount);
  const account = accounts.find(item => item.id === lastUsedAccount);

  const subjectOptions = useMemo<SubjectOption[]>(
    () => Object.entries(account?.customisation?.subjects ?? {})
      .map(([id, value]) => ({
        id,
        name: value.name,
        emoji: value.emoji,
        color: value.color,
      }))
      .filter(item => item.name && item.emoji && item.color)
      .sort((a, b) => a.name.localeCompare(b.name)),
    [account?.customisation?.subjects]
  );

  const [selectedSubjectId, setSelectedSubjectId] = useState(subjectOptions[0]?.id ?? "");
  const [inputDate, setInputDate] = useState(() => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    return today;
  });
  const [content, setContent] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!selectedSubjectId && subjectOptions[0]?.id) {
      setSelectedSubjectId(subjectOptions[0].id);
    }
  }, [selectedSubjectId, subjectOptions]);

  const selectedSubject = subjectOptions.find(item => item.id === selectedSubjectId) ?? subjectOptions[0];
  const canSave = Boolean(account?.id && selectedSubject && content.trim().length > 0);

  const saveHomework = async () => {
    if (!account?.id || !selectedSubject || !canSave || isSaving) {
      return;
    }

    setIsSaving(true);

    const newHomework: Homework = {
      id: "",
      subject: cleanSubjectName(selectedSubject.id),
      content: content.trim(),
      dueDate: inputDate,
      isDone: false,
      returnFormat: ReturnFormat.PAPER,
      attachments: [],
      evaluation: false,
      custom: true,
      createdByAccount: account.id,
    };

    try {
      await addCustomHomeworkToDatabase(newHomework);
      router.back();
    } catch (error) {
      console.error("Error creating custom homework:", error);
      alert(t("Tasks_NewHomework_SaveError"));
    } finally {
      setIsSaving(false);
    }
  };

  const updateDate = (date?: Date) => {
    if (!date) {
      return;
    }

    const nextDate = new Date(date);
    nextDate.setHours(12, 0, 0, 0);
    setInputDate(nextDate);
  };

  return (
    <>
      <NativeHeaderSide side="Left">
        <NativeHeaderPressable onPress={() => { router.back() }}>
          <Icon>
            <X />
          </Icon>
        </NativeHeaderPressable>
      </NativeHeaderSide>

      <NativeHeaderSide
        side="Right"
        // @ts-expect-error Native header side key
        key={"save-custom-homework-" + canSave + "-" + isSaving + "-" + content + "-" + selectedSubjectId + "-" + inputDate.getTime()}
      >
        <NativeHeaderPressable disabled={!canSave || isSaving} onPress={() => { saveHomework(); }}>
          <Check style={{ opacity: (!canSave || isSaving) ? 0.5 : 1 }} color={(!canSave || isSaving) ? colors.text : colors.primary} />
        </NativeHeaderPressable>
      </NativeHeaderSide>

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.containerContent}
        style={styles.container}
      >
        <List>
          {subjectOptions.length > 0 ? (
            <ActionMenu
              actions={subjectOptions.map(subject => ({
                id: subject.id,
                title: subject.name,
                subtitle: subject.id,
                state: selectedSubjectId === subject.id ? "on" : "off",
              }))}
              onPressAction={({ nativeEvent }) => {
                setSelectedSubjectId(nativeEvent.event);
              }}
            >
              <View>
                <Item>
                  <Icon>
                    <Papicons name="font" opacity={selectedSubject ? 1 : 0.5} />
                  </Icon>
                  <Typography variant="body1" style={{ flex: 1 }}>
                    {t("Tasks_NewHomework_Subject")}
                  </Typography>
                  <Trailing>
                    <Stack direction="horizontal" gap={8} hAlign="center">
                      <Typography variant="body1" color="primary">
                        {selectedSubject?.emoji} {selectedSubject?.name}
                      </Typography>
                      <Icon opacity={0.5}>
                        <Papicons name="chevrondown" />
                      </Icon>
                    </Stack>
                  </Trailing>
                </Item>
              </View>
            </ActionMenu>
          ) : (
            <Item>
              <Icon>
                <Papicons name="font" opacity={0.5} />
              </Icon>
              <Typography variant="body1" style={{ flex: 1 }}>
                {t("Tasks_NewHomework_Subject")}
              </Typography>
              <Trailing>
                <Typography variant="body1" color="secondary">
                  {t("Tasks_NewHomework_NoSubjects")}
                </Typography>
              </Trailing>
            </Item>
          )}

          <Item>
            <Icon>
              <Papicons name="calendar" />
            </Icon>
            <Typography variant="body1" style={{ flex: 1, paddingVertical: 6 }}>
              {t("Tasks_NewHomework_Date")}
            </Typography>
            <Trailing>
              {Platform.OS === "ios" ? (
                <DateTimePicker
                  value={inputDate}
                  mode="date"
                  accentColor={colors.primary}
                  locale={locale}
                  display="compact"
                  onChange={(event, date) => {
                    updateDate(date);
                  }}
                />
              ) : (
                <Pressable
                  onPress={() => {
                    DateTimePickerAndroid.open({
                      value: inputDate,
                      mode: "date",
                      design: "material",
                      locale,
                      onChange: (event, date) => {
                        updateDate(date);
                      }
                    });
                  }}
                >
                  <Typography variant="h5" color="primary">
                    {inputDate.toLocaleDateString(locale, {
                      day: "2-digit",
                      month: "short",
                      year: "numeric"
                    })}
                  </Typography>
                </Pressable>
              )}
            </Trailing>
          </Item>
        </List>

        <List>
          <View style={styles.textAreaContainer}>
            <TextInput
              placeholder={t("Tasks_NewHomework_Content")}
              placeholderTextColor={colors.text + "80"}
              value={content}
              onChangeText={setContent}
              multiline
              textAlignVertical="top"
              style={[styles.textArea, { color: colors.text }]}
              selectionColor={colors.primary}
              cursorColor={colors.primary}
            />
          </View>
        </List>

        {subjectOptions.length === 0 && (
          <Typography variant="body2" color="secondary" style={styles.helperText}>
            {t("Tasks_NewHomework_NoSubjectsHelp")}
          </Typography>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  containerContent: {
    paddingBottom: 32,
  },
  textAreaContainer: {
    padding: 16,
  },
  textArea: {
    minHeight: 140,
    fontSize: 16,
    fontFamily: "medium",
  },
  helperText: {
    paddingHorizontal: 6,
  },
});
