// src/pages/AddedPage.jsx - Fixed version with complete equipment details

"use client";

import { useEffect, useState } from "react";
import {
  Card,
  Collapse,
  Button,
  Badge,
  Empty,
  Space,
  Modal,
  message,
  Form,
  Input,
  Select,
  List,
  Pagination,
  Divider,
  Tag,
} from "antd";
import { useDispatch, useSelector } from "react-redux";
import {
  FiChevronRight,
  FiTrash2,
  FiEdit,
  FiFilter,
  FiEye,
  FiMapPin,
  FiAlertTriangle,
  FiClock,
  FiUser,
  FiMonitor,
} from "react-icons/fi";
import {
  updateEquipment,
  deleteEquipment,
  getMyEquipments,
} from "../store/slices/equipmentSlice";
import { specificationsAPI, equipmentAPI, authAPI } from "../services/api";
import EditEquipmentModal from "../components/Equipment/EditEquipmentModal";
import EquipmentIcon from "../components/Equipment/EquipmentIcon";
import { getStatusText, getStatusConfig } from "../utils/statusUtils";

const { Panel } = Collapse;
const { Option } = Select;

const AddedPage = () => {
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [dependencyModalVisible, setDependencyModalVisible] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [dependentSpecifications, setDependentSpecifications] = useState([]);
  const [equipmentToDelete, setEquipmentToDelete] = useState(null);
  const [deletingEquipment, setDeletingEquipment] = useState(new Set());
  const [filters, setFilters] = useState({
    building_id: null,
    room_id: null,
    type_id: null,
  });

  const [user, setUser] = useState(null);

  // Pagination states for each type with pageSize support
  const [paginationByType, setPaginationByType] = useState({});
  const [pageSizeByType, setPageSizeByType] = useState({});

  const [form] = Form.useForm();

  const dispatch = useDispatch();

  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await authAPI.getProfile();
      setUser(data);
      return data;
    };
    fetchUser();
  }, []);

  const {
    myEquipments = [],
    equipmentTypes = [],
    loading,
  } = useSelector((state) => state.equipment);
  const { buildings = [], rooms = [] } = useSelector(
    (state) => state.university
  );

  const getValidEquipment = () => {
    if (!Array.isArray(myEquipments)) {
      console.warn("myEquipments не является массивом:", myEquipments);
      return [];
    }

    return myEquipments.filter(
      (item) =>
        item &&
        typeof item === "object" &&
        item.id &&
        item.name &&
        (item.type_data || item.type)
    );
  };

  const groupEquipmentByType = () => {
    const validEquipment = getValidEquipment();
    let filteredEquipment = [...validEquipment];

    // Apply filters
    if (filters.building_id) {
      filteredEquipment = filteredEquipment.filter(
        (item) => item.room_data?.building === filters.building_id
      );
    }
    if (filters.room_id) {
      filteredEquipment = filteredEquipment.filter(
        (item) => item.room_data?.id === filters.room_id
      );
    }
    if (filters.type_id) {
      filteredEquipment = filteredEquipment.filter(
        (item) => (item.type_data?.id || item.type) === filters.type_id
      );
    }

    const grouped = {};
    filteredEquipment.forEach((item) => {
      const typeName =
        item.type_data?.name ||
        equipmentTypes.find((t) => t.id === item.type)?.name ||
        "Неизвестный тип";
      if (!grouped[typeName]) {
        grouped[typeName] = [];
      }
      grouped[typeName].push(item);
    });

    return grouped;
  };

  const getPaginatedItemsForType = (typeName, items) => {
    const currentPage = paginationByType[typeName] || 1;
    const pageSize = pageSizeByType[typeName] || 5;
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;

    return {
      paginatedItems: items.slice(startIndex, endIndex),
      totalItems: items.length,
      currentPage,
      pageSize,
    };
  };

  const handlePageChangeForType = (typeName, page, pageSize) => {
    setPaginationByType((prev) => ({
      ...prev,
      [typeName]: page,
    }));

    if (pageSize && pageSize !== pageSizeByType[typeName]) {
      setPageSizeByType((prev) => ({
        ...prev,
        [typeName]: pageSize,
      }));
    }
  };

  const checkEquipmentDependencies = async (equipment) => {
    setDeletingEquipment((prev) => new Set(prev).add(equipment.id));

    try {
      const dependentSpecs = [];
      const typeName = equipment.type_data?.name?.toLowerCase() || "";

      const specChecks = [
        {
          field: "computer_specification_id",
          api: specificationsAPI.getComputerSpecs,
          type: "компьютер",
        },
        {
          field: "projector_specification_id",
          api: specificationsAPI.getProjectorSpecs,
          type: "проектор",
        },
        {
          field: "printer_specification_id",
          api: specificationsAPI.getPrinterSpecs,
          type: "принтер",
        },
        {
          field: "tv_specification_id",
          api: specificationsAPI.getTVSpecs,
          type: "телевизор",
        },
        {
          field: "router_specification_id",
          api: specificationsAPI.getRouterSpecs,
          type: "роутер",
        },
        {
          field: "notebook_specification_id",
          api: specificationsAPI.getNotebookSpecs,
          type: "ноутбук",
        },
        {
          field: "monoblok_specification_id",
          api: specificationsAPI.getMonoblokSpecs,
          type: "моноблок",
        },
        {
          field: "whiteboard_specification_id",
          api: specificationsAPI.getWhiteboardSpecs,
          type: "доска",
        },
        {
          field: "extender_specification_id",
          api: specificationsAPI.getExtenderSpecs,
          type: "удлинитель",
        },
        {
          field: "monitor_specification_id",
          api: specificationsAPI.getMonitorSpecs,
          type: "монитор",
        },
      ];

      for (const check of specChecks) {
        if (equipment[check.field] && typeName.includes(check.type)) {
          try {
            const response = await check.api();
            const spec = response.data.find(
              (s) => s.id === equipment[check.field]
            );
            if (spec) {
              const otherEquipmentUsingSpec = myEquipments.filter(
                (eq) => eq.id !== equipment.id && eq[check.field] === spec.id
              );

              if (otherEquipmentUsingSpec.length === 0) {
                dependentSpecs.push({
                  ...spec,
                  type: check.type,
                  field: check.field,
                  isLastUser: true,
                });
              }
            }
          } catch (error) {
            console.error(`Error checking ${check.type} specs:`, error);
          }
        }
      }

      if (dependentSpecs.length > 0) {
        setDependentSpecifications(dependentSpecs);
        setEquipmentToDelete(equipment);
        setDependencyModalVisible(true);
      } else {
        confirmDirectDelete(equipment);
      }
    } catch (error) {
      console.error("Error checking dependencies:", error);
      message.error("Ошибка при проверке зависимостей");
    } finally {
      setDeletingEquipment((prev) => {
        const newSet = new Set(prev);
        newSet.delete(equipment.id);
        return newSet;
      });
    }
  };

  const confirmDirectDelete = (equipment) => {
    Modal.confirm({
      title: "Удалить оборудование?",
      content: `Вы уверены, что хотите удалить "${equipment.name}"?`,
      onOk: () => handleDelete(equipment.id),
      okText: "Да",
      cancelText: "Нет",
      okType: "danger",
    });
  };

  const handleDeleteWithCheck = (equipment) => {
    checkEquipmentDependencies(equipment);
  };

  const handleView = (equipment) => {
    setSelectedEquipment(equipment);
    setDetailModalVisible(true);
  };

  const handleEdit = (equipment) => {
    setSelectedEquipment(equipment);
    setEditModalVisible(true);
  };

  const handleEditModalClose = () => {
    setEditModalVisible(false);
    setSelectedEquipment(null);
    dispatch(getMyEquipments());
  };

  const handleDetailModalClose = () => {
    setDetailModalVisible(false);
    setSelectedEquipment(null);
  };

  const handleDelete = async (id) => {
    try {
      await dispatch(deleteEquipment(id)).unwrap();
      message.success("Оборудование успешно удалено!");
    } catch (error) {
      console.error("Ошибка при удалении оборудования:", error);
      message.error("Ошибка при удалении оборудования");
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      ...(key === "building_id" ? { room_id: null } : {}),
    }));
    setPaginationByType({});
    setPageSizeByType({});
  };

  const clearFilters = () => {
    setFilters({
      building_id: null,
      room_id: null,
      type_id: null,
    });
    setPaginationByType({});
    setPageSizeByType({});
  };

  const hasActiveFilters = () => {
    return filters.building_id || filters.room_id || filters.type_id;
  };

  const getFilteredRooms = () => {
    if (!filters.building_id) return rooms;
    return rooms.filter((room) => room.building === filters.building_id);
  };

  // Helper function to render specification details based on equipment type
  const renderSpecificationDetails = (equipment) => {
    const typeName = equipment.type_data?.name?.toLowerCase() || "";

    // Computer, Notebook, Monoblok specifications
    if (
      typeName.includes("компьютер") ||
      typeName.includes("ноутбук") ||
      typeName.includes("моноблок")
    ) {
      const spec =
        equipment.computer_specification_data ||
        equipment.notebook_specification_data ||
        equipment.monoblok_specification_data ||
        equipment.computer_details ||
        equipment.notebook_char ||
        equipment.monoblok_char;

      if (spec) {
        return (
          <div className="mt-4">
            <h4 className="font-medium mb-3 text-gray-700">
              Технические характеристики
            </h4>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {spec.cpu && (
                  <div>
                    <span className="text-gray-600">Процессор:</span>
                    <div className="font-medium">{spec.cpu}</div>
                  </div>
                )}
                {spec.ram && (
                  <div>
                    <span className="text-gray-600">ОЗУ:</span>
                    <div className="font-medium">{spec.ram}</div>
                  </div>
                )}
                {(spec.storage ||
                  (spec.disk_specifications &&
                    spec.disk_specifications.length > 0)) && (
                  <div>
                    <span className="text-gray-600">Накопитель:</span>
                    <div className="font-medium">
                      {spec.disk_specifications &&
                      spec.disk_specifications.length > 0
                        ? spec.disk_specifications
                            .map(
                              (disk) =>
                                `${disk.capacity_gb}GB ${disk.disk_type}`
                            )
                            .join(", ")
                        : spec.storage}
                    </div>
                  </div>
                )}
                {spec.gpu_specifications &&
                  spec.gpu_specifications.length > 0 && (
                    <div>
                      <span className="text-gray-600">Видеокарта:</span>
                      <div className="font-medium">
                        {spec.gpu_specifications
                          .map((gpu) => gpu.model)
                          .join(", ")}
                      </div>
                    </div>
                  )}
                {spec.monitor_size && (
                  <div>
                    <span className="text-gray-600">Размер монитора:</span>
                    <div className="font-medium">{spec.monitor_size}"</div>
                  </div>
                )}
                {spec.screen_size && (
                  <div>
                    <span className="text-gray-600">Размер экрана:</span>
                    <div className="font-medium">{spec.screen_size}"</div>
                  </div>
                )}
                <div>
                  <span className="text-gray-600">Клавиатура:</span>
                  <div className="font-medium">
                    {spec.has_keyboard ? "Есть" : "Нет"}
                  </div>
                </div>
                <div>
                  <span className="text-gray-600">Мышь:</span>
                  <div className="font-medium">
                    {spec.has_mouse ? "Есть" : "Нет"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      }
    }

    // Projector specifications
    if (typeName.includes("проектор")) {
      const spec =
        equipment.projector_specification_data || equipment.projector_char;
      if (spec) {
        return (
          <div className="mt-4">
            <h4 className="font-medium mb-3 text-gray-700">
              Характеристики проектора
            </h4>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {spec.model && (
                  <div>
                    <span className="text-gray-600">Модель:</span>
                    <div className="font-medium">{spec.model}</div>
                  </div>
                )}
                {spec.lumens && (
                  <div>
                    <span className="text-gray-600">Яркость:</span>
                    <div className="font-medium">{spec.lumens} люмен</div>
                  </div>
                )}
                {spec.resolution && (
                  <div>
                    <span className="text-gray-600">Разрешение:</span>
                    <div className="font-medium">{spec.resolution}</div>
                  </div>
                )}
                {spec.throw_type && (
                  <div>
                    <span className="text-gray-600">Тип проекции:</span>
                    <div className="font-medium">{spec.throw_type}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      }
    }

    // Printer specifications
    if (typeName.includes("принтер")) {
      const spec =
        equipment.printer_specification_data || equipment.printer_char;
      if (spec) {
        return (
          <div className="mt-4">
            <h4 className="font-medium mb-3 text-gray-700">
              Характеристики принтера
            </h4>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {spec.model && (
                  <div>
                    <span className="text-gray-600">Модель:</span>
                    <div className="font-medium">{spec.model}</div>
                  </div>
                )}
                <div>
                  <span className="text-gray-600">Цветная печать:</span>
                  <div className="font-medium">{spec.color ? "Да" : "Нет"}</div>
                </div>
                <div>
                  <span className="text-gray-600">Двусторонняя печать:</span>
                  <div className="font-medium">
                    {spec.duplex ? "Да" : "Нет"}
                  </div>
                </div>
                {spec.serial_number && (
                  <div>
                    <span className="text-gray-600">Серийный номер:</span>
                    <div className="font-medium">{spec.serial_number}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      }
    }

    // TV specifications
    if (typeName.includes("телевизор")) {
      const spec = equipment.tv_specification_data || equipment.tv_char;
      if (spec) {
        return (
          <div className="mt-4">
            <h4 className="font-medium mb-3 text-gray-700">
              Характеристики телевизора
            </h4>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {spec.model && (
                  <div>
                    <span className="text-gray-600">Модель:</span>
                    <div className="font-medium">{spec.model}</div>
                  </div>
                )}
                {spec.screen_size && (
                  <div>
                    <span className="text-gray-600">Размер экрана:</span>
                    <div className="font-medium">{spec.screen_size}"</div>
                  </div>
                )}
                {spec.resolution && (
                  <div>
                    <span className="text-gray-600">Разрешение:</span>
                    <div className="font-medium">{spec.resolution}</div>
                  </div>
                )}
                {spec.panel_type && (
                  <div>
                    <span className="text-gray-600">Тип матрицы:</span>
                    <div className="font-medium">{spec.panel_type}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      }
    }

    // Router specifications
    if (typeName.includes("роутер")) {
      const spec = equipment.router_specification_data || equipment.router_char;
      if (spec) {
        return (
          <div className="mt-4">
            <h4 className="font-medium mb-3 text-gray-700">
              Характеристики роутера
            </h4>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {spec.model && (
                  <div>
                    <span className="text-gray-600">Модель:</span>
                    <div className="font-medium">{spec.model}</div>
                  </div>
                )}
                {spec.ports && (
                  <div>
                    <span className="text-gray-600">Количество портов:</span>
                    <div className="font-medium">{spec.ports}</div>
                  </div>
                )}
                {spec.wifi_standart && (
                  <div>
                    <span className="text-gray-600">WiFi стандарт:</span>
                    <div className="font-medium">{spec.wifi_standart}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      }
    }

    // Monitor specifications
    if (typeName.includes("монитор")) {
      const spec =
        equipment.monitor_specification_data || equipment.monitor_char;
      if (spec) {
        return (
          <div className="mt-4">
            <h4 className="font-medium mb-3 text-gray-700">
              Характеристики монитора
            </h4>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {spec.model && (
                  <div>
                    <span className="text-gray-600">Модель:</span>
                    <div className="font-medium">{spec.model}</div>
                  </div>
                )}
                {spec.screen_size && (
                  <div>
                    <span className="text-gray-600">Размер экрана:</span>
                    <div className="font-medium">{spec.screen_size}"</div>
                  </div>
                )}
                {spec.resolution && (
                  <div>
                    <span className="text-gray-600">Разрешение:</span>
                    <div className="font-medium">{spec.resolution}</div>
                  </div>
                )}
                {spec.panel_type && (
                  <div>
                    <span className="text-gray-600">Тип матрицы:</span>
                    <div className="font-medium">{spec.panel_type}</div>
                  </div>
                )}
                {spec.refresh_rate && (
                  <div>
                    <span className="text-gray-600">Частота обновления:</span>
                    <div className="font-medium">{spec.refresh_rate} Hz</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      }
    }

    // Whiteboard specifications
    if (typeName.includes("доска")) {
      const spec =
        equipment.whiteboard_specification_data || equipment.whiteboard_char;
      if (spec) {
        return (
          <div className="mt-4">
            <h4 className="font-medium mb-3 text-gray-700">
              Характеристики доски
            </h4>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {spec.model && (
                  <div>
                    <span className="text-gray-600">Модель:</span>
                    <div className="font-medium">{spec.model}</div>
                  </div>
                )}
                {spec.screen_size && (
                  <div>
                    <span className="text-gray-600">Размер:</span>
                    <div className="font-medium">{spec.screen_size}"</div>
                  </div>
                )}
                {spec.touch_type && (
                  <div>
                    <span className="text-gray-600">Тип касания:</span>
                    <div className="font-medium">{spec.touch_type}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      }
    }

    // Extender specifications
    if (typeName.includes("удлинитель")) {
      const spec =
        equipment.extender_specification_data || equipment.extender_char;
      if (spec) {
        return (
          <div className="mt-4">
            <h4 className="font-medium mb-3 text-gray-700">
              Характеристики удлинителя
            </h4>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {spec.model && (
                  <div>
                    <span className="text-gray-600">Модель:</span>
                    <div className="font-medium">{spec.model}</div>
                  </div>
                )}
                {spec.ports && (
                  <div>
                    <span className="text-gray-600">Количество портов:</span>
                    <div className="font-medium">{spec.ports}</div>
                  </div>
                )}
                {spec.length && (
                  <div>
                    <span className="text-gray-600">Длина кабеля:</span>
                    <div className="font-medium">{spec.length} м</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      }
    }

    return null;
  };

  const renderEquipmentItem = (item) => {
    const statusConfig = getStatusConfig(item.status);
    const isDeleting = deletingEquipment.has(item.id);

    return (
      <div
        key={item.id}
        className="flex items-center justify-between p-4 bg-white rounded-lg border hover:shadow-sm transition-shadow"
      >
        <div className="flex items-center space-x-4 flex-1">
          <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
            <EquipmentIcon
              type={
                item.type_data?.name ||
                equipmentTypes.find((t) => t.id === item.type)?.name
              }
            />
          </div>
          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-1">
              <span className="font-medium text-gray-800">{item.name}</span>
              <span
                className="px-2 py-1 rounded text-xs font-medium"
                style={{
                  backgroundColor: statusConfig.bgColor,
                  color: statusConfig.color,
                  border: `1px solid ${statusConfig.borderColor}`,
                }}
              >
                {statusConfig.text}
              </span>
            </div>
            <div className="flex items-center space-x-4 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <FiMapPin className="text-gray-400" />
                <span>
                  {item.room_data?.number && item.room_data?.name
                    ? `${item.room_data.number} - ${item.room_data.name}`
                    : "Комната не указана"}
                </span>
              </div>
              <span>ИНН: {item.inn || "Не присвоен"}</span>
              <span>ID: {item.id}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Button
            type="text"
            icon={<FiEye />}
            onClick={() => handleView(item)}
            size="small"
            title="Подробнее"
            className="text-blue-500 hover:text-blue-700"
          />
          {user?.role && user?.role !== "user" ? (
            <>
              <Button
                type="text"
                icon={<FiEdit />}
                onClick={() => handleEdit(item)}
                size="small"
                title="Редактировать"
                className="text-indigo-500 hover:text-indigo-700"
              />
              <Button
                type="text"
                danger
                icon={<FiTrash2 />}
                onClick={() => handleDeleteWithCheck(item)}
                size="small"
                title="Удалить"
                loading={isDeleting}
                className="text-red-500 hover:text-red-700"
              />
            </>
          ) : (
            ""
          )}
        </div>
      </div>
    );
  };

  const renderEquipmentList = () => {
    const groupedEquipment = groupEquipmentByType();

    if (Object.keys(groupedEquipment).length === 0) {
      if (hasActiveFilters()) {
        return (
          <div className="text-center py-8">
            <Empty
              description="Оборудование по заданным фильтрам не найдено"
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            />
            <Button type="link" onClick={clearFilters} className="mt-2">
              Очистить фильтры
            </Button>
          </div>
        );
      }
      return (
        <Empty
          description="Нет добавленного оборудования"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      );
    }

    return (
      <div>
        <Collapse
          expandIcon={({ isActive }) => (
            <FiChevronRight
              className={`transition-transform ${isActive ? "rotate-90" : ""}`}
            />
          )}
          className="space-y-2"
        >
          {Object.entries(groupedEquipment).map(([typeName, items]) => {
            const { paginatedItems, totalItems, currentPage, pageSize } =
              getPaginatedItemsForType(typeName, items);

            return (
              <Panel
                key={typeName}
                header={
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                        <EquipmentIcon
                          type={typeName}
                          className="text-green-600"
                        />
                      </div>
                      <span className="font-medium">{typeName}</span>
                    </div>
                    <Badge
                      count={totalItems}
                      style={{ backgroundColor: "#6366f1" }}
                      className="mr-4"
                    />
                  </div>
                }
              >
                <div className="space-y-4">
                  <div className="space-y-2">
                    {paginatedItems.map(renderEquipmentItem)}
                  </div>

                  {totalItems > 5 && (
                    <div className="flex justify-end pt-4 border-t">
                      <Pagination
                        current={currentPage}
                        pageSize={pageSize}
                        total={totalItems}
                        onChange={(page, size) =>
                          handlePageChangeForType(typeName, page, size)
                        }
                        onShowSizeChange={(current, size) =>
                          handlePageChangeForType(typeName, current, size)
                        }
                        showQuickJumper={false}
                        showSizeChanger={true}
                        showTotal={(total, range) =>
                          `${range[0]}-${range[1]} из ${total} единиц`
                        }
                        size="default"
                        pageSizeOptions={["5", "10", "20", "50"]}
                      />
                    </div>
                  )}
                </div>
              </Panel>
            );
          })}
        </Collapse>
      </div>
    );
  };

  return (
    <div>
      <Card className="shadow-sm">
        <div className="flex space-x-4 mb-6 p-4 bg-gray-50 rounded-lg">
          <Select
            placeholder="Корпус"
            className="w-40"
            value={filters.building_id}
            onChange={(value) => handleFilterChange("building_id", value)}
            allowClear
          >
            {buildings.map((building) => (
              <Option key={building.id} value={building.id}>
                {building.name}
              </Option>
            ))}
          </Select>

          <Select
            placeholder="Комната"
            className="w-48"
            value={filters.room_id}
            onChange={(value) => handleFilterChange("room_id", value)}
            allowClear
            disabled={!filters.building_id}
          >
            {getFilteredRooms().map((room) => (
              <Option key={room.id} value={room.id}>
                {room.number} - {room.name}
              </Option>
            ))}
          </Select>

          <Select
            placeholder="Тип оборудования"
            className="w-48"
            value={filters.type_id}
            onChange={(value) => handleFilterChange("type_id", value)}
            allowClear
          >
            {equipmentTypes.map((type) => (
              <Option key={type.id} value={type.id}>
                <div className="flex items-center space-x-2">
                  <EquipmentIcon type={type.name} />
                  <span>{type.name}</span>
                </div>
              </Option>
            ))}
          </Select>

          <Button
            icon={<FiFilter />}
            onClick={clearFilters}
            disabled={!hasActiveFilters()}
          >
            Очистить
          </Button>
        </div>

        {hasActiveFilters() && (
          <div className="mb-4 p-3 bg-indigo-50 rounded-lg">
            <div className="flex items-center space-x-2 text-sm text-indigo-800">
              <span>Активные фильтры:</span>
              {filters.building_id && (
                <span className="px-2 py-1 bg-indigo-200 rounded text-xs">
                  Корпус:{" "}
                  {buildings.find((b) => b.id === filters.building_id)?.name}
                </span>
              )}
              {filters.room_id && (
                <span className="px-2 py-1 bg-indigo-200 rounded text-xs">
                  Комната: {rooms.find((r) => r.id === filters.room_id)?.number}{" "}
                  - {rooms.find((r) => r.id === filters.room_id)?.name}
                </span>
              )}
              {filters.type_id && (
                <span className="px-2 py-1 bg-indigo-200 rounded text-xs">
                  Тип:{" "}
                  {equipmentTypes.find((t) => t.id === filters.type_id)?.name}
                </span>
              )}
            </div>
          </div>
        )}

        {renderEquipmentList()}
      </Card>

      {/* Enhanced Detail Modal */}
      <Modal
        title="Подробная информация об оборудовании"
        open={detailModalVisible}
        onCancel={handleDetailModalClose}
        footer={[
          <Button key="close" onClick={handleDetailModalClose}>
            Закрыть
          </Button>,
        ]}
        width={900}
      >
        {selectedEquipment && (
          <div className="space-y-6">
            {/* Basic Info */}
            <div>
              <h3 className="text-lg font-medium text-indigo-600 mb-4">
                {selectedEquipment.name}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="text-gray-500">ИНН:</span>
                  <span className="ml-2 font-medium">
                    {selectedEquipment.inn || "Не указан"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Тип:</span>
                  <span className="ml-2 font-medium">
                    {selectedEquipment.type_data?.name || "Неизвестный тип"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Статус:</span>
                  <span
                    className="ml-2 px-2 py-1 rounded text-sm"
                    style={{
                      backgroundColor: getStatusConfig(selectedEquipment.status)
                        .bgColor,
                      color: getStatusConfig(selectedEquipment.status).color,
                      border: `1px solid ${
                        getStatusConfig(selectedEquipment.status).borderColor
                      }`,
                    }}
                  >
                    {getStatusConfig(selectedEquipment.status).text}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Активность:</span>
                  <span
                    className={`ml-2 px-2 py-1 rounded text-sm ${
                      selectedEquipment.is_active
                        ? "bg-green-100 text-green-600"
                        : "bg-red-100 text-red-600"
                    }`}
                  >
                    {selectedEquipment.is_active ? "Активно" : "Неактивно"}
                  </span>
                </div>
              </div>
            </div>

            {/* Description and Location */}
            <div className="bg-indigo-50 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium mb-2">Описание</h4>
                  <p className="text-gray-700">
                    {selectedEquipment.description || "Описание не указано"}
                  </p>
                </div>
                <div>
                  <h4 className="font-medium mb-2 flex items-center">
                    <FiMapPin className="mr-2" />
                    Местоположение
                  </h4>
                  <p className="text-gray-700">
                    {selectedEquipment.room_data
                      ? `${selectedEquipment.room_data.number} - ${selectedEquipment.room_data.name}`
                      : "Не указано"}
                  </p>
                  {selectedEquipment.room_data?.building_data && (
                    <p className="text-gray-600 text-sm mt-1">
                      Корпус: {selectedEquipment.room_data.building_data.name}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Render dynamic technical specifications */}
            {renderSpecificationDetails(selectedEquipment)}

            {/* Contract Information */}
            {selectedEquipment.contract_data && (
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Информация о договоре</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Номер договора:</span>
                    <div className="font-medium">
                      {selectedEquipment.contract_data.number}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-600">Дата заключения:</span>
                    <div className="font-medium">
                      {new Date(
                        selectedEquipment.contract_data.signed_date
                      ).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Author Information */}
            {selectedEquipment.author && (
              <div className="bg-purple-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2 flex items-center">
                  <FiUser className="mr-2" />
                  Информация о создании
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Автор:</span>
                    <div className="font-medium">
                      {selectedEquipment.author.first_name}{" "}
                      {selectedEquipment.author.last_name}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-600">Email:</span>
                    <div className="font-medium">
                      {selectedEquipment.author.email}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-600">Роль:</span>
                    <div className="font-medium">
                      {selectedEquipment.author.role}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-600">Дата создания:</span>
                    <div className="font-medium">
                      {new Date(
                        selectedEquipment.created_at
                      ).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Equipment Image */}
            {(selectedEquipment.photo || selectedEquipment.image) && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3">Фото оборудования</h4>
                <img
                  src={selectedEquipment.photo || selectedEquipment.image}
                  alt={selectedEquipment.name}
                  className="max-w-full h-auto rounded-lg shadow-md"
                  style={{ maxHeight: "300px", objectFit: "contain" }}
                />
              </div>
            )}

            {/* QR Code */}
            {selectedEquipment.inn && (
              <div className="bg-blue-50 p-4 rounded-lg text-center">
                <h4 className="font-medium mb-3">QR Код</h4>
                <div className="inline-block p-3 bg-white rounded-lg shadow-sm">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?data=${selectedEquipment.inn}&size=200x200&bgcolor=FFFFFF&color=000000&format=png`}
                    alt="QR Code"
                    className="w-32 h-32 mx-auto"
                  />
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Уникальный идентификатор:{" "}
                  {selectedEquipment.uid || selectedEquipment.inn}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Edit Equipment Modal */}
      <EditEquipmentModal
        visible={editModalVisible}
        onCancel={handleEditModalClose}
        equipment={selectedEquipment}
        equipmentTypes={equipmentTypes}
      />

      {/* Dependency Check Modal */}
      <Modal
        title={
          <div className="flex items-center space-x-2">
            <FiAlertTriangle className="text-orange-500" />
            <span>Внимание: найдены связанные характеристики</span>
          </div>
        }
        visible={dependencyModalVisible}
        onCancel={() => {
          setDependencyModalVisible(false);
          setDependentSpecifications([]);
          setEquipmentToDelete(null);
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setDependencyModalVisible(false);
              setDependentSpecifications([]);
              setEquipmentToDelete(null);
            }}
          >
            Отмена
          </Button>,
          <Button
            key="delete"
            type="primary"
            danger
            onClick={() => {
              setDependencyModalVisible(false);
              confirmDirectDelete(equipmentToDelete);
              setDependentSpecifications([]);
              setEquipmentToDelete(null);
            }}
          >
            Удалить все равно
          </Button>,
        ]}
        width={800}
      >
        <div className="space-y-4">
          <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
            <p className="text-orange-800">
              <strong>
                Данное оборудование является единственным пользователем
                следующих характеристик:
              </strong>
            </p>
            <p className="text-sm text-orange-700 mt-2">
              При удалении оборудования эти характеристики станут
              неиспользуемыми. Рекомендуется сначала отредактировать
              оборудование или удалить неиспользуемые характеристики.
            </p>
          </div>

          <div className="max-h-60 overflow-y-auto">
            <List
              dataSource={dependentSpecifications}
              renderItem={(spec) => (
                <List.Item className="border-b hover:bg-gray-50 transition-colors">
                  <div className="w-full flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-800">
                        {spec?.model || spec.cpu || `Характеристика ${spec.id}`}
                      </div>
                      <div className="text-sm text-gray-500">
                        Тип: {spec.type} • ID: {spec.id}
                      </div>
                    </div>
                    <Button
                      type="link"
                      onClick={() => {
                        setDependencyModalVisible(false);
                        setSelectedEquipment(equipmentToDelete);
                        setEditModalVisible(true);
                      }}
                      className="text-indigo-600"
                    >
                      Редактировать оборудование →
                    </Button>
                  </div>
                </List.Item>
              )}
            />
          </div>

          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <p className="text-blue-800 text-sm">
              💡 <strong>Рекомендация:</strong> Отредактируйте оборудование и
              измените или удалите привязку к характеристикам, либо удалите
              оборудование вместе с неиспользуемыми характеристиками.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AddedPage;
