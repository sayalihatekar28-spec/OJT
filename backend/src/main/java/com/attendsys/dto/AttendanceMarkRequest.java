package com.attendsys.dto;

import java.util.Map;

public class AttendanceMarkRequest {
    private Long subjectId;
    private String date;
    private Map<Long, String> studentStatus;

    public Long getSubjectId()                    { return subjectId; }
    public String getDate()                       { return date; }
    public Map<Long, String> getStudentStatus()   { return studentStatus; }
    public void setSubjectId(Long v)              { this.subjectId = v; }
    public void setDate(String v)                 { this.date = v; }
    public void setStudentStatus(Map<Long,String> v) { this.studentStatus = v; }
}
