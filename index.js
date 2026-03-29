// Elementos del DOM
const taskInput = document.getElementById("taskInput");
const addTaskBtn = document.getElementById("addTaskBtn");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const clearCompletedBtn = document.getElementById("clearCompleted");
const filterButtons = document.querySelectorAll(".filter-btn");

// Estado de la aplicación
let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let currentFilter = "all";
let editingTaskId = null;

// Inicialización
document.addEventListener("DOMContentLoaded", () => {
    renderTasks();
    updateCounts();
    setupEventListeners();
});

// Configurar event listeners
function setupEventListeners() {
    // Agregar tarea con botón
    addTaskBtn.addEventListener("click", addTask);
    
    // Agregar tarea con Enter
    taskInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            addTask();
        }
    });
    
    // Filtros
    filterButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            currentFilter = btn.dataset.filter;
            
            // Actualizar botones activos
            filterButtons.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            
            renderTasks();
        });
    });
    
    // Limpiar completadas
    clearCompletedBtn.addEventListener("click", clearCompleted);
}

// Guardar tareas en localStorage
function saveTasks() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
}

// Agregar nueva tarea
function addTask() {
    const text = taskInput.value.trim();
    
    if (text === "") {
        // Pequeña animación de error
        taskInput.style.borderColor = "#dc3545";
        setTimeout(() => {
            taskInput.style.borderColor = "";
        }, 500);
        return;
    }
    
    // Crear nueva tarea con ID único
    const newTask = {
        id: Date.now(),
        text: text,
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    tasks.unshift(newTask); // Agregar al inicio
    taskInput.value = "";
    
    saveTasks();
    renderTasks();
    updateCounts();
    
    // Focus en el input para seguir agregando
    taskInput.focus();
}

// Renderizar tareas según filtro actual
function renderTasks() {
    taskList.innerHTML = "";
    
    // Filtrar tareas
    const filteredTasks = tasks.filter(task => {
        if (currentFilter === "pending") return !task.completed;
        if (currentFilter === "completed") return task.completed;
        return true; // "all"
    });
    
    // Mostrar estado vacío si no hay tareas
    if (filteredTasks.length === 0) {
        emptyState.classList.remove("hidden");
        taskList.style.display = "none";
    } else {
        emptyState.classList.add("hidden");
        taskList.style.display = "block";
    }
    
    // Renderizar cada tarea
    filteredTasks.forEach(task => {
        const li = createTaskElement(task);
        taskList.appendChild(li);
    });
    
    updateClearButton();
}

// Crear elemento de tarea
function createTaskElement(task) {
    const li = document.createElement("li");
    li.className = `task-item ${task.completed ? "completed" : ""}`;
    li.dataset.id = task.id;
    
    li.innerHTML = `
        <div class="task-content">
            <div class="task-checkbox"></div>
            <span class="task-text">${escapeHtml(task.text)}</span>
        </div>
        <div class="task-actions">
            <button class="task-btn btn-edit" title="Editar">✏️</button>
            <button class="task-btn btn-delete" title="Eliminar">🗑️</button>
        </div>
    `;
    
    // Event listeners
    const checkbox = li.querySelector(".task-checkbox");
    const taskText = li.querySelector(".task-text");
    const editBtn = li.querySelector(".btn-edit");
    const deleteBtn = li.querySelector(".btn-delete");
    
    // Toggle completado
    checkbox.addEventListener("click", () => toggleTask(task.id));
    taskText.addEventListener("click", () => toggleTask(task.id));
    
    // Editar tarea
    editBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        startEditing(task.id, taskText);
    });
    
    // Eliminar tarea
    deleteBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        deleteTask(task.id, li);
    });
    
    return li;
}

// Toggle estado de tarea
function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        renderTasks();
        updateCounts();
    }
}

// Iniciar edición de tarea
function startEditing(id, textElement) {
    if (editingTaskId !== null) return; // Solo una edición a la vez
    
    editingTaskId = id;
    const task = tasks.find(t => t.id === id);
    
    const originalText = task.text;
    textElement.contentEditable = true;
    textElement.classList.add("editing");
    textElement.focus();
    
    // Seleccionar todo el texto
    const range = document.createRange();
    range.selectNodeContents(textElement);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    
    // Función para guardar edición
    const saveEdit = () => {
        const newText = textElement.textContent.trim();
        
        if (newText === "") {
            textElement.textContent = originalText;
        } else {
            task.text = newText;
            saveTasks();
        }
        
        textElement.contentEditable = false;
        textElement.classList.remove("editing");
        editingTaskId = null;
        renderTasks();
    };
    
    // Guardar con Enter
    const handleKeyPress = (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            saveEdit();
            textElement.removeEventListener("keypress", handleKeyPress);
            textElement.removeEventListener("blur", handleBlur);
        }
        if (e.key === "Escape") {
            textElement.textContent = originalText;
            textElement.contentEditable = false;
            textElement.classList.remove("editing");
            editingTaskId = null;
            textElement.removeEventListener("keypress", handleKeyPress);
            textElement.removeEventListener("blur", handleBlur);
        }
    };
    
    // Guardar al perder foco
    const handleBlur = () => {
        saveEdit();
        textElement.removeEventListener("keypress", handleKeyPress);
        textElement.removeEventListener("blur", handleBlur);
    };
    
    textElement.addEventListener("keypress", handleKeyPress);
    textElement.addEventListener("blur", handleBlur);
}

// Eliminar tarea con animación
function deleteTask(id, element) {
    // Animación de salida
    element.style.animation = "taskSlideOut 0.3s ease-out";
    
    setTimeout(() => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
        updateCounts();
    }, 300);
}

// Limpiar tareas completadas
function clearCompleted() {
    const completedCount = tasks.filter(t => t.completed).length;
    
    if (completedCount === 0) return;
    
    if (confirm(`¿Deseas eliminar ${completedCount} tarea${completedCount > 1 ? 's' : ''} completada${completedCount > 1 ? 's' : ''}?`)) {
        tasks = tasks.filter(t => !t.completed);
        saveTasks();
        renderTasks();
        updateCounts();
    }
}

// Actualizar contadores
function updateCounts() {
    const allCount = tasks.length;
    const pendingCount = tasks.filter(t => !t.completed).length;
    const completedCount = tasks.filter(t => t.completed).length;
    
    document.getElementById("countAll").textContent = allCount;
    document.getElementById("countPending").textContent = pendingCount;
    document.getElementById("countCompleted").textContent = completedCount;
}

// Actualizar botón de limpiar completadas
function updateClearButton() {
    const completedCount = tasks.filter(t => t.completed).length;
    clearCompletedBtn.disabled = completedCount === 0;
}

// Escapar HTML para prevenir XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Agregar animación de salida al CSS dinámicamente
const style = document.createElement('style');
style.textContent = `
    @keyframes taskSlideOut {
        to {
            opacity: 0;
            transform: translateX(100%);
        }
    }
`;
document.head.appendChild(style);




